import test from 'node:test';
import assert from 'node:assert/strict';
import { Rally, server, gameWon, dt } from '../src/app/play/simulation.mjs';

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
  for (const style of ['Mira', 'Noor', 'Dev']) {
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
