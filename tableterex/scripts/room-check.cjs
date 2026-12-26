// Run against a local Wrangler instance or explicitly specify the public host.
const WebSocket = require('next/dist/compiled/ws');
const assert = require('node:assert/strict');
const origin = process.argv[2] || 'http://127.0.0.1:8791';
const peers = [];
const sleep = n => new Promise(resolve => setTimeout(resolve, n));
async function until(check, timeout = 9000) {
  const end = Date.now() + timeout;
  while (!check()) {
    if (Date.now() > end) throw Error('Timeout: ' + check);
    await sleep(30);
  }
}
async function join(path, name) {
  const { receivedFrame } = await import('../src/app/play/onlineMotion.mjs');
  const socket = new WebSocket(origin.replace('http', 'ws') + '/rally-live/' + path, { origin });
  const send = (type, data) => socket.send(JSON.stringify({ type, ...data }));
  const peer = { send, socket, deltas: 0 };
  peers.push(peer);
  const avatar = { A: 'Yuna', B: 'Rex', C: 'Mira', D: 'Ezra', Left: 'Unknown', Right: 'Vikram' }[name];
  socket.onopen = () => send('join', { name, avatar, motion: ['D', 'Right'].includes(name) ? 0 : 1, token: crypto.randomUUID() });
  socket.onmessage = ({ data }) => {
    const result = JSON.parse(data);
    if (Array.isArray(result) || result.type === 'frame') {
      if (Array.isArray(result)) peer.deltas++;
      peer.frame = receivedFrame(peer.frame, result, performance.now());
    } else peer[result.type] = result;
  };
  socket.onerror = e => console.error(e.message);
  await until(() => peer.room || peer.error);
  return peer;
}
async function checkCombat(size) {
  const host = await join('create/' + size + '/combat', 'A');
  const players = [host];
  for (const name of ['B','C','D'].slice(0, size - 1))
    players.push(await join('join/' + host.room.code, name));
  assert.ok(players.every(p => p.room.combat));
  for (const p of players) p.send('ready', { ready: true });
  await until(() => host.room.players.every(p => p?.ready));
  host.send('start');
  await until(() => players.every(p => p.frame?.phase === 'draft'));
  const { offers } = host.frame.combat.draft;
  for (const i of [0,1]) players[i].send('pick', { round: 1, kit: offers[i][0] });
  await until(() => players.every(p => p.frame.phase === 'serve'));
  players[1].send('input', { x: -.89 });
  const { point, pockets } = host.frame.combat;
  host.send('fuse', { round: 1, point, inventory: pockets[0].join('/'), first: 0, second: 1 });
  await until(() => players.every(p => p.frame.combat.loaded === 0 &&
    p.frame.combat.pockets[0][0] === offers[0][0].repeat(2)));
  host.send('serve');
  await until(() => players.every(p => p.frame.phase === 'break'));
  for (const p of players) {
    if (p === host) assert.ok(p.deltas > 0);
    assert.equal(p.frame.winner, 0);
    assert.equal(p.frame.combat.pockets[0].length, 0);
    const bonus = { Fire: 12, Gale: 11 }[offers[0][0]] || 0;
    assert.equal(p.frame.combat.team[1].hp, 60 - bonus);
    p.send('leave');
  }
  console.log('Combat passed with ' + size + ' players. Draft, fusion and damage synchronized.');
}
async function check() {
  await checkCombat(2);
  await checkCombat(4);
  const a = await join('create/4/5', 'A');
  const path = 'join/' + a.room.code;
  const b = await join(path, 'B');
  const c = await join(path, 'C');
  const d = await join(path, 'D');
  const extra = await join(path, 'Fifth');
  assert.match(extra.error.error, /full/);
  a.send('partner', { seat: 1 });
  await until(() => b.room.me === 2 && c.room.me === 1);
  const four = [a, b, c, d];
  for (const p of four) p.send('ready', { ready: true, classicBall: p === a ? 'Steam' : '__proto__' });
  await until(() => a.room.players.every(p => p.ready));
  assert.equal(a.room.players[a.room.me].classicBall, 'Steam');
  assert.ok(a.room.players.every((p, i) => i === a.room.me || p.classicBall === null));
  assert.deepEqual(a.room.players.map(p => p.avatar), ['Yuna', 'Mira', 'Rex', 'Ezra']);
  b.send('start');
  await sleep(300);
  assert.equal(a.room.game, null);
  a.send('start');
  await until(() => four.every(p => p.frame?.phase === 'serve'));
  b.send('serve');
  await sleep(250);
  assert.equal(a.frame.phase, 'serve');
  a.send('serve');
  await until(() => four.every(p => p.frame?.score[0] === 1));
  assert.ok(a.deltas > 0 && b.deltas > 0 && c.deltas > 0);
  assert.equal(d.deltas, 0);
  for (const p of four) p.send('leave');
  console.log('Doubles passed. Teams, full room, host and serve permissions, synchronized scoring.');

  const left = await join('create/2/5', 'Left');
  const right = await join('join/' + left.room.code, 'Right');
  assert.deepEqual(right.room.players.map(p => p.avatar), ['Kai', 'Vikram']);
  const two = [left, right];
  const ready = async () => {
    for (const p of two) p.send('ready', { ready: true });
    await until(() => left.room.players.every(p => p.ready));
    left.send('start');
    await until(() => left.frame?.phase === 'serve' && !left.frame.score.some(Boolean));
  };
  await ready();
  for (let i = 0; i < 5; i++) {
    await until(() => left.frame.phase === 'serve');
    right.send('input', { x: 0.87 });
    left.send('input', { x: 0 });
    // On the right team's serve, aim centrally then pull away before the return.
    const serving = left.frame.server;
    if (serving === 1) right.send('input', { x: 0 });
    two[serving].send('serve');
    if (serving === 1) {
      await until(() => right.frame.phase === 'live');
      right.send('input', { x: 0.87 });
    }
    await until(() => two.every(p => p.frame.score[0] === i + 1));
  }
  await until(() => two.every(p => p.room.game?.phase === 'done'));
  await ready();
  assert.equal(left.frame.server, 1);
  for (const p of two) p.send('leave');
  console.log('Singles passed. Finished 5–0 and restarted with the opposite server.');
}
check().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => {
  for (const p of peers) if (p.socket.readyState === WebSocket.OPEN) {
    p.send('leave');
    p.socket.close();
  }
});
