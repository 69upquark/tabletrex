import test from 'node:test';
import assert from 'node:assert/strict';
import {
  heroes,
  balls,
  recipes,
  combine,
  startRun,
  draw,
  reward,
  attempt,
  landing,
  settle,
  climb,
  rings,
  offers,
} from '../src/app/play/rogue.mjs';
import { Rogue, poweredBounce } from '../src/app/play/rogueEngine.mjs';

function cmd(g, type, data = {}, seat = g.server) {
  g.dispatch(seat, { type, rev: g.rev, ...data });
}

test('draw uses distinct slots, one redraw, no replacement, and replayed seeds', () => {
  const r = startRun('Kai', 31);
  const initial = [...r.queue],
    a = r.queue[0];
  assert.ok(draw(r, a, true));
  assert.equal(r.queue[4], a);
  assert.equal(draw(r, r.queue[0], true), false);
  assert.equal(draw(r, a), false);
  assert.ok(draw(r, r.queue[0]));
  assert.equal(draw(r, r.queue[0]), false);
  assert.deepEqual(attempt(r).queue, initial);
});

test('all fusions are symmetric and consume only tier I slots', () => {
  for (const [a, b] of recipes) {
    assert.equal(combine(b, a), a + b);
    assert.equal(combine(a, b), a + b);
    assert.equal(combine(a, a), a + '2');
    for (const bad of ['P', a + '2', a + b]) assert.equal(combine(a, bad), null);
  }
  const r = startRun('Kai', 20);
  r.result = 'clear';
  r.copy = 'H';
  assert.equal(offers(r)[0], 'H');
  assert.equal(new Set(offers(r)).size, 3);
  const claims = [{ id: 'H', slot: 4 }, null];
  const next = climb(r, claims, 'workshop', [0, 1]);
  assert.deepEqual(next.rack, ['HG', 'P', 'B', 'T', 'H2']);
  for (const p of [
    [0, 0],
    [4, 1],
    [4, 8],
    ['0', 1],
  ])
    assert.equal(climb(r, claims, 'workshop', p), null);
  assert.equal(reward(r, [{ id: 'T', slot: 0 }]), null);
  assert.equal(reward(r, [], [])[4], 'H');
  assert.deepEqual(r.rack, ['H', 'G', 'B', 'T', 'H']);
});

test('Rest, Dare and retry restore the correct rack and hearts', () => {
  const r = startRun('Kai', 3);
  r.result = 'clear';
  assert.equal(climb(r, [null], 'rest', []).redraws, 2);
  r.hearts = 1;
  const healed = climb(r, [null], 'rest', []);
  assert.equal(healed.redraws, 1);
  assert.equal(healed.hearts, 2);
  const dare = climb(r, [null], 'dare', []);
  assert.equal(rings(dare)[0].r, 0.25 * 0.7);
  const p = { returns: 2 };
  landing(dare, p, 0.44, -0.88, 'B2', 'HG');
  assert.deepEqual(p, { returns: 3, gold: 60, streak: 10, tier: 10, copy: 'H' });
  const retry = attempt(dare);
  assert.equal(retry.copy, null);
  assert.equal(rings(retry)[0].r, 0.25);
  assert.deepEqual(retry.rack, dare.rack);
});

test('third return and first gold stack once on loss, including last serve clear', () => {
  const r = startRun('Kai', 1);
  r.score = 80;
  r.slot = 0;
  r.queue = [];
  const p = { returns: 2 };
  landing(r, p, 0.44, -0.88, 'HG');
  landing(r, p, -0.44, -0.88, 'H');
  settle(r, p, false, 'Net');
  settle(r, p, true, 'Out');
  assert.equal(r.score, 120);
  assert.equal(r.result, 'clear');
  assert.equal(r.hearts, 2);
  assert.equal(r.stats.serves, 1);
  r.floor = 3;
  assert.notDeepEqual(rings(r, 1), rings(r, 2));
  assert.deepEqual(rings(r, 2), rings(r, 3));
});

test('Rex receives Plain before loss checks, then loses a heart and finally the run', () => {
  let r = startRun('Rex', 1);
  for (let n = 0; n < 2; n++) {
    r.queue = [];
    r.slot = 2;
    settle(r, {}, false, 'Serve fault');
    assert.deepEqual(r.queue, [5]);
    draw(r, 5);
    assert.equal(settle(r, {}, false, 'Net'), n ? 'over' : 'retry');
    assert.equal(r.hearts, 1 - n);
    r = attempt(r);
  }
});

test('hot and kick change the physical ball at the bounce, fades and copies do not', () => {
  const b = { vx: 0, vy: 1, vz: 4 };
  poweredBounce(b, 'HB', -1);
  assert.deepEqual(b, { vx: -1.9, vy: 1, vz: 5 });
  poweredBounce(b, 'GT', 1);
  assert.equal(b.vz, 5);
  b.vz = 11;
  poweredBounce(b, 'H2', 1);
  assert.ok(Math.hypot(b.vz, b.vx, b.vy) <= 11.00001);
});

test('let and reload preserve slot and pending power, boss locks the last trick', () => {
  const g = new Rogue(['Kai'], 11);
  g.run.floor = 4;
  g.run.used = 1;
  cmd(g, 'next');
  cmd(g, 'pick', { slot: g.run.queue[0] });
  cmd(g, 'serve');
  g.strike(true);
  assert.equal(g.warning, 'T');
  const old = g.run.slot;
  const snapshot = structuredClone(g.checkpoint());
  g.net = true;
  g.bounces = 0;
  g.ball.z = -0.7;
  g.bounce();
  assert.equal(g.phase, 'serve');
  assert.equal(g.run.slot, old);
  assert.equal(g.run.warned, false);
  g.run.last = 'HG';
  g.strike(true);
  assert.equal(g.warning, 'HG');
  g.strike();
  assert.equal(g.fx, 'HG');
  cmd(g, 'arm');
  g.strike();
  assert.equal(g.toCopy, null);
  assert.equal(g.point.spent, true);
  const restored = new Rogue(['Kai'], 11, false, snapshot);
  assert.equal(restored.phase, 'serve');
  assert.equal(restored.run.slot, old);
  assert.equal(restored.run.used, 1);
  assert.equal(restored.run.last, null);
});

test('reproducible simulation at 30, 60 and 120 Hz', () => {
  const play = (hz) => {
    const g = new Rogue(['Kai'], 37);
    cmd(g, 'next');
    cmd(g, 'pick', { slot: g.run.queue[0] });
    cmd(g, 'serve');
    for (let i = 0; i < hz * 3; i++) g.advance(1 / hz);
    return [g.phase, g.hits, g.run.receipt, g.frame().ball];
  };
  assert.deepEqual(play(30), play(60));
  assert.deepEqual(play(60), play(120));
});

test('all heroes can finish five floors by placing deep blocks, with no reward drops', () => {
  for (const hero of Object.keys(heroes)) {
    const g = new Rogue([hero], 5);
    assert.ok(!g.run.route.includes(hero));
    for (let n = 0; n < 65 && !['won', 'over'].includes(g.phase); n++) {
      if (['preview', 'receipt', 'clear'].includes(g.phase)) cmd(g, 'next');
      if (g.phase === 'reward')
        cmd(g, 'commit', { claims: g.run.copy ? [null, null] : [null], stop: 'rest', pair: [] });
      if (g.phase === 'draw') cmd(g, 'pick', { slot: g.run.queue[0] });
      if (g.phase !== 'serve') continue;
      cmd(g, 'serve', { side: g.run.used % 2 ? -1 : 1 });
      for (let i = 0; i < 5000 && g.phase !== 'receipt'; i++) {
        if (g.phase === 'live' && g.turn === 0) {
          const b = g.ball;
          if (!g.point.spent && !g.armed) cmd(g, 'arm');
          cmd(g, 'input', { x: b.x + (b.vx * (1.375 - b.z)) / b.vz });
        }
        g.advance(1 / 120);
      }
    }
    assert.equal(
      g.phase,
      'won',
      hero + ' failed floor ' + (g.run.floor + 1) + ' at ' + g.run.score,
    );
    assert.ok(g.run.score >= 220);
  }
});

for (const size of [2, 4])
  test('online ' + size + ' seats keep turn, floor and menu ownership in sync', () => {
    const g = new Rogue(['Kai', 'Mira', 'Rex', 'Yuna'].slice(0, size), 13, true);
    cmd(g, 'next', {}, 1);
    assert.equal(g.phase, 'preview');
    for (let n = 0; n < 2; n++) {
      cmd(g, 'next');
      cmd(g, 'pick', { slot: g.run.queue[0] });
      cmd(g, 'serve');
      for (let j = 0; j < 60; j++) g.advance(0.04);
      assert.equal(g.phase, 'receipt');
      assert.equal(g.run.score, 20);
      cmd(g, 'next');
      assert.equal(g.team, 1 - n);
    }
    assert.equal(g.server, size === 4 ? 2 : 0);
    g.run.result = 'clear';
    g.enter('receipt');
    cmd(g, 'next');
    assert.equal(g.team, 1);
    g.run.result = 'clear';
    g.enter('receipt');
    cmd(g, 'next');
    assert.equal(g.phase, 'clear');
    for (let i = 0; i < 2; i++) {
      assert.equal(g.team, i);
      g.advance(15);
      assert.equal(g.phase, 'reward');
      g.advance(56);
      assert.equal(g.runs[i].floor, 1);
    }
    assert.equal(g.phase, 'preview');
    assert.equal(g.team, 0);
    g.run.result = 'over';
    g.runs[1].result = 'clear';
    g.enter('receipt');
    cmd(g, 'next');
    assert.equal(g.phase, 'done');
    assert.equal(g.winner, 1);
  });

function serveBall(id, size = 1, side = 1) {
  const g = new Rogue(['Ezra', 'Kai', 'Mira', 'Yuna'].slice(0, size), 87, size > 1);
  g.run.rack.fill(id);
  cmd(g, 'next');
  cmd(g, 'pick', { slot: g.run.queue[0] });
  cmd(g, 'serve', { side });
  return g;
}

test('Ezra has his own rack, distinct route and flat drive', () => {
  assert.deepEqual(Object.keys(heroes), ['Kai', 'Mira', 'Yuna', 'Ezra', 'Vikram', 'Rex']);
  const speeds = ['Ezra', 'Kai'].map((hero) => {
    const g = new Rogue([hero], 87);
    assert.equal(g.run.hero, hero);
    g.run.slot = 0;
    g.enter('serve');
    g.pads[0].swing = g.clock;
    g.pads[0].dy = 1;
    g.strike();
    return -g.ball.vz;
  });
  assert.equal(speeds[0], speeds[1] * 1.12);
});

for (const [id, fx] of Object.entries(balls))
  test(id + ' fires on service, with correct net, bounce and reset across all formats', () => {
    for (const size of [1, 2, 4]) {
      const g = serveBall(id, size);
      let hidden = false,
        split = false,
        landed = false,
        rate,
        kick;
      for (let n = 0; n < 600; n++) {
        const prev = { ...g.ball };
        g.advance(1 / 240);
        const f = g.frame();
        if (g.hits === 2 || f.phase === 'receipt') break;
        if (f.phase !== 'live') continue;
        assert.equal(f.fx.id, id === 'P' ? undefined : id);
        if (f.fx.hide) {
          assert.ok(g.netTime !== null && g.bounceTime === null);
          hidden = true;
        }
        if (f.fx.split) {
          split = true;
          assert.equal(f.fx.split, fx.alpha);
          if (fx.late) assert.ok(g.bounceTime !== null);
        }
        if (g.bounceTime != null && !landed) {
          rate = g.ball.vz / prev.vz;
          kick = g.ball.vx - prev.vx;
          landed = true;
        }
      }
      assert.equal(hidden, !!fx.fade);
      assert.equal(split, !!fx.split);
      assert.ok(landed);
      if (fx.speed) assert.ok(rate > 1.04, 'forward boost');
      if (fx.kick) assert.ok((size === 4 ? -1 : 1) * kick > fx.kick - 0.35, 'lateral kick');
      assert.equal(g.point.returns, 0);
      assert.equal(g.point.spent, undefined);
      assert.equal(g.frame().fx.id, undefined);
      assert.equal(g.point.effects[0]?.landed, id === 'P' ? undefined : true);
    }
  });

test('a separate charged return survives the automatic serve and expires after one hit', () => {
  const g = serveBall('HG');
  for (let n = 0; n < 600 && g.hits < 2; n++) g.advance(1 / 240);
  assert.equal(g.hits, 2);
  cmd(g, 'arm');
  g.strike();
  assert.equal(g.fx, 'HG');
  assert.equal(g.point.spent, true);
  cmd(g, 'arm');
  assert.equal(g.armed, false);
  g.strike();
  g.strike();
  assert.equal(g.fx, null);
  assert.deepEqual(
    g.point.effects.map((x) => x.role),
    ['serve', 'return'],
  );
});

test('a kick changes sign with the server side, and a bot reacts to the incoming power', () => {
  const reactions = ['H', 'G', 'B', 'T'].map((id) => {
    const g = serveBall(id);
    for (let n = 0; n < 600 && g.hits < 2; n++) g.advance(1 / 240);
    assert.equal(g.hits, 2);
    return g.ball.vz;
  });
  assert.equal(new Set(reactions).size, 4);
  assert.ok(reactions[0] > reactions[1] + 1);
  for (const side of [-1, 1]) {
    const g = serveBall('B', 2, side);
    for (let n = 0; n < 600 && g.bounceTime === null; n++) g.advance(1 / 240);
    assert.equal(Math.sign(g.ball.vx), side);
  }
});
