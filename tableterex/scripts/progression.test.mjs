import test from 'node:test';
import assert from 'node:assert/strict';
import { Rally } from '../src/app/play/simulation.mjs';
import { Rogue } from '../src/app/play/rogueEngine.mjs';
import { target } from '../src/app/play/rogue.mjs';
import { pointerX } from '../src/app/play/courtSize.mjs';
import { Duel } from '../src/app/play/combatEngine.mjs';
import { startRoad, travel, nodes } from '../src/app/play/road.mjs';
import { createRun, charge, selectKit } from '../src/app/play/combat.mjs';
import { kits } from '../src/app/play/combatKits.mjs';

const match = (level = 0) => new Rally({
  mode: 'match', level, style: 'Dev', hand: 1, limit: 5, best: 1, interval: 1, seed: 35,
});

test('serve prompt distinguishes a descending toss from a ball already too low', () => {
  const g = match();
  assert.equal(g.serveCue, 'Toss · Space');
  g.toss();
  assert.equal(g.serveCue, 'Wait…');
  for (let i = 0; i < 95; i++) g.step();
  assert.equal(g.serveCue, 'Strike now');
  for (let i = 0; i < 32; i++) g.step();
  assert.equal(g.serveCue, 'Too low');
});

test('Learn starts narrow and slower, then ramps up without affecting the higher presets', () => {
  function attack(level, points) {
    const g = match(level);
    g.score = [points, points];
    Object.assign(g.ball, { x: 0, y: .28, z: -1.42 });
    g.strike(-1);
    return [g.ball.vz, Math.abs(g.ball.vx / g.ball.vz)];
  }
  const steps = [attack(0, 0), attack(0, 1), attack(0, 3), attack(1, 0), attack(2, 0)];
  for (let i = 1; i < steps.length; i++) {
    assert.ok(steps[i][0] > steps[i - 1][0] && steps[i][1] > steps[i - 1][1]);
  }
  assert.deepEqual(attack(2, 0), attack(2, 4));
});

test('table edge and net calls use the crossing rather than the end of the physics tick', () => {
  const g = match();
  g.launchServe(1);
  g.bounces = 0;
  Object.assign(g.ball, { x: .76, y: .021, z: -.5, vx: 2, vy: -2, vz: -5 });
  g.step();
  assert.ok(g.ball.x > .7625);
  assert.equal(g.bounces, 1);
  assert.ok(g.stats.landings[0][0] <= .7625);
  const high = match();
  high.launchServe(1);
  high.bounces = 0;
  Object.assign(high.ball, { z: .001, vz: -6, y: .175, vy: -2 });
  high.step();
  assert.equal(high.netTouch, false);
  const low = match();
  low.launchServe(1);
  low.bounces = 0;
  Object.assign(low.ball, { z: .001, vz: -6, y: .156, vy: 2 });
  low.step();
  assert.deepEqual(low.score, [0, 1]);
  assert.equal(low.stats.net, 1);
});

test('portrait and landscape Combat aiming cover both corners at every sensitivity', () => {
  for (const [width, height] of [[320, 640], [1280, 720]]) {
    const rect = {left: 20, width, height};
    for (const sensitivity of [.65, 1, 1.45]) {
      const at = x => pointerX(rect, rect.left + width * x, false, sensitivity);
      assert.ok(at(0) < -.7625 && at(1) > .7625);
      assert.equal(at(.5), 0);
      assert.ok(at(.25) < 0 && at(.75) > 0);
    }
  }
});

test('new solo Rogue goals persist across checkpoints and leave server thresholds intact', () => {
  const solo = new Rogue(['Mira'], 4);
  const resumed = new Rogue(['Mira'], 4, false, structuredClone(solo.checkpoint()));
  const online = new Rogue(['Mira', 'Kai'], 4, true);
  const goals = g => [0, 1, 2, 3, 4].map(floor => target({...g.run, floor}));
  assert.deepEqual(goals(solo), [80, 110, 150, 180, 220]);
  assert.deepEqual(goals(resumed), goals(solo));
  assert.deepEqual(goals(online), [120, 140, 170, 190, 220]);
  assert.ok(solo.shotWindow > online.shotWindow);
  solo.run.floor = 2;
  assert.equal(solo.shotWindow, online.shotWindow);
});

test('all four opening opponents introduce plain service before powers and limit return pace', () => {
  const rivals = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const r = createRun(seed * 65537);
    selectKit(r, kits.Fire, 'Fire', 'Ice');
    startRoad(r);
    travel(r, nodes(r)[0].id);
    rivals.add(r.road.foe.name);
    r.point = 2;
    assert.equal(charge(r), null);
    r.point = 6;
    assert.equal(charge(r), r.road.foe.element);
    r.point = 0;
    const g = new Duel(r, {hand: 1, player: 'Mira'});
    g.serve();
    Object.assign(g.ball, {x: 0, y: .24, z: -1.4, vz: -5});
    r.shot.legal = true;
    g.strike(1, 0);
    assert.ok(g.ball.vz > 0 && g.ball.vz <= 5.35);
  }
  assert.equal(rivals.size, 4);
});
