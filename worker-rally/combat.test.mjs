import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CombatRoom } from './combat.mjs';
import { Match } from './match.mjs';
import { Rogue } from '../tableterex/src/app/play/rogueEngine.mjs';
import { kits } from '../tableterex/src/app/play/combatKits.mjs';
import { pointerX } from '../tableterex/src/app/play/courtSize.mjs';

function pick(room, i, index = 0) {
  room.dispatch(room.captains[i], { type: 'pick', round: room.round, kit: room.offers[i][index] });
}

test('captains lock one offered kit each, stale picks and untrusted inputs are ignored', () => {
  const g = new CombatRoom(4);
  const kit = g.offers[0][1];
  for (const [seat, round, key] of [[2,1,kit], [0,2,kit], [0,1,'__proto__'], [0,1,{}]]) {
    g.dispatch(seat, { type: 'pick', round, kit: key });
    assert.deepEqual(g.picks, [null, null]);
  }
  pick(g, 0, 1);
  pick(g, 0, 2);
  assert.equal(g.picks[0], kit);
  const snapshot = g.frame();
  assert.deepEqual(snapshot.combat.draft.locked, [true, false]);
  assert.equal(snapshot.combat.draft.picks, undefined);
  pick(g, 1);
  assert.equal(g.phase, 'serve');
  assert.equal(g.r.team[0][kits[kit].face], kits[kit].rubber);
  assert.deepEqual(g.pockets[0], [kit, kit]);
  assert.equal(g.pads[0].face, g.pads[2].face);
  g.dispatch(2, {type:'flip'});
  assert.notEqual(g.pads[0].face, g.pads[2].face);
});

test('only the serving seat can fuse two current charges once', () => {
  for (const size of [2,4]) {
    const g = new CombatRoom(size);
    const kit = g.offers[0][0];
    const second = kit === 'Echo' ? 'Bloom' : 'Echo';
    g.dispatch(0, { type: 'pick', round: 1, kit, second });
    pick(g, 1);
    const request = { type: 'fuse', round: 1, point: g.frame().combat.point,
      first: 1, second: 0, inventory: [kit, second].join('/') };
    for (let i = 1; i < size; i++) g.dispatch(i, request);
    for (const invalid of [{point: 0}, {round: 2}, {first: 0}, {second: 3}, {inventory: ''}])
      g.dispatch(0, {...request, ...invalid});
    assert.deepEqual(g.pockets[0], [kit,second]);
    g.dispatch(0, request);
    g.dispatch(0, request);
    assert.deepEqual(g.pockets[0], [second + kit]);
    assert.equal(g.loaded, 0);
    g.serve(0);
    g.advance(.9);
    assert.equal(g.r.shot.tag, second + kit);
  }
});

test('both ends can arm their own charge, replay a let and deal actual elemental damage', () => {
  for (const size of [2,4]) for (let i = 0; i < size; i++) {
    const g = new CombatRoom(size, i);
    const team = i % 2;
    g.advance(18);
    assert.equal(g.phase, 'serve');
    g.pockets[team] = ['Fire'];
    const other = (i + 1) % size;
    g.dispatch(other, { type: 'arm', slot: 0 });
    g.dispatch(other, { type: 'serve' });
    assert.equal(g.loaded, -1);
    assert.equal(g.phase, 'serve');
    g.dispatch(i, { type: 'arm', slot: 0 });
    g.serve(i);
    g.advance(.9);
    g.point(null, 'Let');
    g.advance(2);
    assert.equal(g.loaded, 0);
    assert.equal(g.server, i);
    g.dispatch(other, { type:'input', x: -.88 });
    g.serve(i);
    for (let k=0;k<100 && g.phase!=='break';k++) g.advance(.04);
    assert.equal(g.phase, 'break');
    assert.equal(g.winner, team);
    assert.equal(g.r.team[1-team].hp, 45);
    assert.equal(g.pockets[team].length, 0);
    assert.equal(g.reactions[1-team].damage, 30);
    g.advance(2);
    assert.equal(g.r.team[1-team].hp, 40);
  }
});

test('knockouts rotate captains and servers, reset HP and stack upgrades through a decider', () => {
  const g = new CombatRoom(4, 1);
  for (let round = 1; round <= 3; round++) {
    assert.equal(g.round, round);
    assert.equal(g.phase, 'draft');
    assert.deepEqual(g.captains, round === 2 ? [2,3] : [0,1]);
    assert.ok(g.offers.every((list,i) => list.length === 3 && list.every(k=>!g.history[i].includes(k))));
    pick(g, 0);
    pick(g, 1);
    assert.equal(g.server, round);
    assert.ok(g.r.team.every(p => p.hp === p.max && p.hp === 75));
    assert.ok(g.pockets.every(pack => pack.length === round + 1));
    g.serve(g.server);
    g.advance(.9);
    const winner = round % 2;
    g.r.team[1-winner].hp = 10;
    g.point(winner, 'Out');
    assert.equal(g.reactions[1-winner].ko, true);
    g.advance(3);
  }
  assert.equal(g.phase, 'done');
  assert.equal(g.winner, 1);
  assert.deepEqual(g.score, [1,2]);
});

test('an entire 2v2 combat room can finish through movement and timing alone', () => {
  const g = new CombatRoom(4);
  for (let t = 0; t < 5000 && g.phase !== 'done'; t++) {
    if (g.phase === 'serve') {
      g.dispatch(g.server,{ type: 'arm', slot: 0 });
      g.dispatch(g.server,{ type: 'serve' });
    }
    if (g.phase === 'live' && g.turn%2 === 0)
      g.dispatch(g.turn,{ type:'input', x:g.ball.x, swing:true });
    g.advance(.04);
  }
  assert.equal(g.phase, 'done');
  assert.equal(g.winner, 0);
  assert.deepEqual(g.score, [2,0]);
});

test('all doubles modes share a wider bounce area, net and controls, singles stay regulation size', () => {
  for (const size of [2,4]) {
    const g = new Match(size, 5);
    const r = new Rogue(['Kai','Vikram','Rex','Mira'].slice(0,size), 21, true);
    const c = new CombatRoom(size);
    assert.deepEqual(g.table, r.table);
    assert.deepEqual(g.table, c.table);
    assert.equal(g.table.half, .7625 * (size === 4 ? 1.14 : 1));
    assert.equal(g.table.post, .915 * g.table.scale);
    g.phase = 'live';
    g.bounces = 0;
    g.hits = 2;
    Object.assign(g.ball, { x: .83, z: .75, y: .021, vy: -1 });
    g.step();
    assert.equal(g.phase, size === 4 ? 'live' : 'break');
    const rect = { left: 0, width: 390, height: 844 };
    assert.ok(pointerX(rect,390,size===4) > g.table.half);
  }
});
