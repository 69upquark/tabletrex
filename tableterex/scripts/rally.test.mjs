import test from 'node:test';
import assert from 'node:assert/strict';
import {
  Rally,
  server,
  gameWon,
  dt,
  flight,
  rebound,
  strokeDepth,
  interpolate,
} from '../src/app/play/simulation.mjs';

function game(options = {}) {
  return new Rally({
    mode: 'practice',
    style: 'Mira',
    hand: 1,
    seed: 33,
    feed: 'Flat',
    placement: 0,
    level: 0,
    limit: 11,
    best: 1,
    interval: 1,
    ...options,
  });
}
function advance(g, until, seconds = 6) {
  for (let i = 0; i < seconds / dt; i++) {
    if (until(g)) return;
    g.step();
  }
  assert.fail('Timeout in ' + g.phase + ' ' + g.message);
}
test('service alternates by two until deuce, then every point', () => {
  assert.equal(server(1, 0, 11, 0), 0);
  assert.equal(server(1, 1, 11, 0), 1);
  assert.equal(server(10, 10, 11, 1), 1);
  assert.equal(server(11, 10, 11, 1), 0);
  assert.equal(gameWon(11, 10, 11), false);
  assert.equal(gameWon(10, 12, 11), true);
});
test('all centre feeds support a passive block and record the bounce and replay', () => {
  for (const feed of ['Flat', 'Backspin', 'Topspin']) {
    const g = game({ feed });
    advance(g, (x) => x.phase === 'break');
    assert.equal(g.stats.returns, 1);
    assert.deepEqual(g.score, [1, 0]);
    assert.ok(g.lastReplay.frames[g.lastReplay.contact.time]);
    assert.ok(g.stats.landings[0][1] < 0);
  }
});
test('early serve is a fault, a falling toss can clear both halves', () => {
  const early = game({ mode: 'serve' });
  early.toss();
  early.action();
  assert.deepEqual(early.score, [0, 1]);
  assert.equal(early.notice.icon, 'early');
  assert.match(early.notice.hint, /falling/);
  const late = game({ mode: 'serve' });
  late.toss();
  advance(late, (x) => x.phase === 'break');
  assert.equal(late.notice.icon, 'late');
  const valid = game({ mode: 'serve' });
  valid.toss();
  advance(valid, (g) => g.ball.vy < -0.7);
  valid.action();
  advance(valid, (g) => g.phase === 'break');
  assert.deepEqual(valid.score, [1, 0]);
});
test('challenge reproduces all ten feeds independent of UI and training settings', () => {
  const run = (options) => {
    const g = game({ mode: 'challenge', ...options }),
      shots = [];
    for (let n = 0; n < 10; n++) {
      advance(g, (x) => x.phase === 'live');
      shots.push([g.ball.vx, g.ball.spin]);
      advance(g, (x) => x.phase === 'break');
    }
    advance(g, (x) => x.phase === 'done');
    assert.equal(g.score[0] + g.score[1], 10);
    return shots;
  };
  assert.deepEqual(run({}), run({ feed: 'Topspin', placement: 0.38, hand: -1 }));
  assert.notDeepEqual(run({}), run({ seed: 34 }));
});
test('assisted freeze can resume after two misses', () => {
  const g = game({ placement: 0.38 });
  advance(g, (x) => x.phase === 'align', 12);
  assert.equal(g.misses, 2);
  g.action();
  advance(g, (x) => x.phase === 'break');
});
test('all bot styles can finish a match with correct game count', () => {
  for (const style of ['Kai', 'Mira', 'Noor', 'Dev']) {
    const g = game({ mode: 'match', style, best: 3, limit: 5 });
    advance(
      g,
      (x) => {
        if (x.phase === 'serve') x.toss();
        if (x.phase === 'toss' && x.ball.vy < -0.95) x.action();
        return x.phase === 'done';
      },
      180,
    );
    assert.equal(Math.max(...g.games), 2);
  }
});

test('opposite spin bends flight in opposite directions', () => {
  const run = (spin, sideSpin) => {
    const b = { x: 0, y: 0.3, z: 1, vx: 0, vy: 1, vz: -6, spin, sideSpin };
    for (let i = 0; i < 45; i++) flight(b);
    return b;
  };
  assert.ok(run(-120, 0).y < run(0, 0).y);
  assert.ok(run(0, 0).y < run(120, 0).y);
  assert.ok(run(0, 140).x < 0 && run(0, -140).x > 0);
});

test('table friction dissipates slip without a sideways kick from pure sidespin', () => {
  const b = { y: 0.02, vx: 0, vy: -2, vz: 4, spin: 0, sideSpin: 170 };
  rebound(b);
  assert.equal(b.vx, 0);
  assert.ok(b.vy > 0 && b.vy < 2);
  assert.ok(b.spin > 0 && b.vz < 4);
  const forward = { y: 0.02, vx: 0, vy: -2, vz: 4, spin: 300 };
  rebound(forward);
  assert.ok(forward.vz > 4 && forward.spin < 300);
});

test('contact replay aligns with service and samples time between snapshots', () => {
  const g = game({ mode: 'serve' });
  g.toss();
  advance(g, (x) => x.ball.vy < -1);
  const before = g.snapshot();
  g.action();
  const frame = g.history[g.contact.time];
  assert.ok(g.contact.service);
  assert.equal(frame.ball.x, frame.player.x);
  assert.equal(frame.ball.y, frame.player.y);
  assert.ok(Math.abs(frame.ball.z - frame.player.z) < 0.03);
  g.step();
  const after = g.snapshot(),
    mid = interpolate(before, after, 0.5);
  assert.ok(mid.ball.z < before.ball.z && mid.ball.z > after.ball.z);
});

test('stroke recovers smoothly and a contact can only count once', () => {
  assert.equal(strokeDepth(0), 0);
  assert.ok(strokeDepth(0.13) > strokeDepth(0.06));
  assert.equal(strokeDepth(0.29), 0);
  const g = game();
  advance(g, (x) => x.ball.z > 1);
  g.swing(0.45);
  advance(g, (x) => x.phase === 'break');
  assert.equal(g.hits, 1);
  assert.ok(g.contact.speed > 5);
});

test('miss feedback and replay use the measured paddle crossing for either hand', () => {
  for (const hand of [-1, 1]) {
    const g = game({ hand, placement: 0.35 });
    advance(g, x => x.phase === 'break');
    assert.equal(g.notice.title, 'Missed');
    assert.match(g.notice.hint, hand > 0 ? /right/ : /left/);
    assert.equal(g.impact.kind, 'miss');
    assert.equal(g.lastReplay.frames.at(-1).impact.x, g.miss.x);
    const scored = g.score.slice();
    advance(g, x => x.phase === 'ready');
    assert.deepEqual(g.score, scored);
    assert.equal(g.impact, null);
    assert.equal(g.pose().rest, 1);
    advance(g, x => x.phase === 'live');
    assert.equal(g.pose().rest, 0);
  }
});

test('a let preserves the run, three faults cost one life and retries stop at zero', () => {
  const g = game({ mode: 'run' });
  g.launchServe(1);
  g.netTouch = true;
  g.bounces = 0;
  g.ball.z = -0.7;
  g.bounce();
  assert.equal(g.notice.icon, 'let');
  assert.equal(g.run.left, 3);
  assert.deepEqual(g.score, [0, 0]);
  for (const lives of [1, 0]) {
    for (let i = 0; i < 3; i++) {
      advance(g, x => x.phase === 'serve');
      g.action();
      g.action();
      assert.equal(g.run.left, 2 - i);
    }
    advance(g, x => x.phase === 'done');
    assert.equal(g.run.lives, lives);
    g.nextFloor();
    assert.equal(g.run.floor, 1);
    assert.equal(g.phase, lives ? 'serve' : 'done');
  }
});

test('gold, streaks and winners stack and a reward applies to the next floor only', () => {
  const g = game({ mode: 'run' });
  for (const reward of ['serve', 'wide', 'gold', 'serve', 'wide']) {
    const floor = g.run.floor;
    assert.equal(g.run.goal, [80, 110, 140, 180, 220][floor - 1]);
    g.launchServe(1);
    for (let n = 0; n < 6; n++) {
      g.bounces = 0;
      Object.assign(g.ball, { x: g.targets[0].x, z: g.targets[0].z, vy: -2, y: 0.02 });
      g.bounce();
    }
    g.point(0, 'Opponent missed', 'missed');
    assert.equal(g.run.score, 60 + g.run.gold * 6 + 20 + 20);
    assert.equal(g.run.card.bonus, g.run.score);
    advance(g, x => x.phase === 'done');
    g.nextFloor(reward);
    if (floor === 5) {
      assert.equal(g.phase, 'done');
      assert.equal(g.run.floor, 5);
    } else {
      assert.equal(g.run.floor, floor + 1);
      assert.equal(g.run.score, 0);
      assert.equal(g.run.left, reward === 'serve' ? 4 : 3);
      assert.equal(g.targets[1].r, reward === 'wide' ? 0.235 : 0.17);
      assert.equal(g.run.gold, reward === 'gold' ? 45 : 30);
    }
  }
});
