import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Match } from './match.mjs';

test('four human seats rotate on each contact, including the diagonal serve', () => {
  const match = new Match(4, 5);
  match.serve(2);
  assert.equal(match.phase, 'serve');
  match.serve(0);
  const contacts = [];
  for (let i = 0; i < 240 && contacts.length < 8; i++) {
    const prev = match.hits;
    if (match.phase === 'live') {
      const receiver = match.turn;
      match.input(receiver, match.ball.x * (receiver % 2 ? -1 : 1), false);
      match.input((receiver + 2) % 4, 0.75, true);
    }
    match.advance(0.04);
    if (prev !== match.hits) contacts.push(match.last);
  }
  assert.deepEqual(contacts, [0, 1, 2, 3, 0, 1, 2, 3]);
  assert.deepEqual(match.score, [0, 0]);
  assert.ok(match.pads.every(p => p.swing < 0));
});

test('games end with a two-point lead and the server rotates every point at deuce', () => {
  for (const size of [2, 4]) {
    const m = new Match(size, 5);
    for (let i = 0; i < 8; i++) {
      assert.equal(m.server, Math.floor(i / 2) % size);
      m.point(i % 2, 'Missed');
      m.reset();
    }
    m.point(null, 'Let');
    m.reset();
    assert.deepEqual(m.score, [4, 4]);
    assert.equal(m.server, 0);
    m.point(1, 'Net');
    assert.equal(m.phase, 'break');
    m.reset();
    assert.equal(m.server, 1);
    m.point(1, 'Missed');
    assert.equal(m.phase, 'done');
    assert.deepEqual(m.score, [4, 6]);
  }
});

test('idle serve, input bounds, one point for a miss and automatic recovery', () => {
  const m = new Match(2, 11);
  m.input(1, Infinity, false);
  assert.equal(m.pads[1].target, 0);
  m.input(1, 20, false);
  assert.equal(m.pads[1].target, 0.93);
  for (let i = 0; i < 400; i++) m.advance(0.04);
  assert.equal(m.phase, 'serve');
  assert.deepEqual(m.score, [1, 0]);
  assert.equal(m.server, 0);
});

test('both teams can serve and drive with the same physics', () => {
  for (const first of [0, 1]) {
    const m = new Match(2, 11, first);
    m.serve(first);
    for (let i = 0; i < 50 && m.hits < 2; i++) {
      if (m.hits === 1 && Math.abs(m.ball.z) > 0.95 && m.ball.z * m.ball.vz > 0)
        m.input(1 - first, 0, true);
      m.advance(0.04);
    }
    assert.equal(m.hits, 2);
    assert.ok(Math.abs(m.ball.vz) > 5.7);
    assert.equal(m.turn, first);
  }
});
