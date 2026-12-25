import test from 'node:test';
import assert from 'node:assert/strict';
import { classicBalls, classicBounce, classicId } from '../src/app/play/classic.mjs';
import { bases, fusionKey } from '../src/app/play/fusion.mjs';
import { Rally, rebound } from '../src/app/play/simulation.mjs';
import { Match } from '../../worker-rally/match.mjs';

test('Classic offers all eight cores and every ordered pair, with bounded effects', () => {
  const ids = [...bases, ...bases.flatMap(a => bases.map(b => fusionKey(a, b)))];
  assert.equal(new Set(ids).size, 72);
  for (const id of ids) {
    assert.equal(classicId(id), id);
    const { name, detail, pace, lift, kick } = classicBalls[id];
    assert.ok(name && detail && Math.abs(pace) <= 12 && Math.abs(lift) <= 14 && Math.abs(kick) <= 81);
  }
  for (const bad of [undefined, null, {}, ['Steam'], '__proto__', 'constructor', 'bogus'])
    assert.equal(classicId(bad), null);
});

const solo = (classicBall, mode = 'match') => new Rally({
  mode, level: 0, limit: 5, best: 1, style: 'Kai', hand: 1, placement: 0, classicBall,
});

test('Classic applies the serve effect once, then restores standard returns and rearms next point', () => {
  for (const dir of [1, -1]) {
    const plain = solo(), equipped = solo('Gale');
    for (const g of [plain, equipped]) {
      if (dir < 0) { g.score[0] = 2; g.reset(); }
      g.launchServe(dir);
      g.bounce(0, dir * .65);
    }
    assert.equal(equipped.ball.vx, plain.ball.vx);
    plain.bounce(0, -dir * .65);
    equipped.bounce(0, -dir * .65);
    assert.equal(equipped.ball.vx, plain.ball.vx + dir * .54);
    equipped.strike(-dir);
    assert.equal(equipped.ball.classicBall, undefined);
    equipped.reset();
    assert.equal(equipped.ball.classicBall, 'Gale');
  }
  for (const mode of ['run','practice','challenge','serve'])
    assert.equal(solo('Gale', mode).ball.classicBall, undefined);
});

test('A let skips the effect and keeps the equipped ball for the replay', () => {
  const g = solo('Gale');
  g.launchServe(1);
  g.bounce(0, .65);
  g.netTouch = true;
  const ordinary = { ...g.ball };
  rebound(ordinary);
  g.bounce(0, -.65);
  assert.equal(g.ball.vx, ordinary.vx);
  assert.deepEqual(g.score, [0, 0]);
  g.reset();
  assert.equal(g.ball.classicBall, 'Gale');
});

function serve(size, seat, balls) {
  const match = new Match(size, 5, seat, balls);
  let landing;
  match.landed = b => { landing = { ...b }; };
  match.serve(seat);
  for (let i = 0; i < 250 && !landing; i++) match.advance(.01);
  assert.ok(landing);
  return landing;
}

test('Online singles and doubles use only the serving seat’s ball on a legal serve', () => {
  for (const size of [2, 4]) {
    for (let seat = 0; seat < size; seat++) {
      const plain = serve(size, seat);
      const balls = Array(size).fill('Fire');
      for (const id of [...Object.keys(classicBalls), null, 'invalid']) {
        balls[seat] = id;
        const expected = { ...plain };
        classicBounce(expected, id);
        assert.deepEqual(serve(size, seat, balls), expected);
      }
    }
  }
});
