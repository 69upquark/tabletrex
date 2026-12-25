import { test } from 'node:test';
import assert from 'node:assert/strict';
import { receivedFrame, renderFrame, smoothCourt, sendPosition } from '../src/app/play/onlineMotion.mjs';
import { Match } from '../../worker-rally/match.mjs';
import { CombatRoom } from '../../worker-rally/combat.mjs';

function packet(t, ball, turn = 0, hits = 1) {
  return { phase: 'live', t, ball, turn, hits };
}
function pair(start, end) {
  const first = receivedFrame(null, packet(1,start), 1000);
  return receivedFrame(first, packet(1.04,end),1040);
}

test('movement sends the latest target immediately and stays within the room update budget', () => {
  for (const hz of [30,60,90,120,144,1000]) {
    const sent = [], c = { x: 0 }, send = message => sent.push(message);
    for (let i=0;i<hz;i++) {
      c.x = i / hz;
      sendPosition(c,send,i*1000/hz);
      sendPosition(c,send,i*1000/hz);
    }
    assert.equal(sent.length,25);
    assert.deepEqual(sent[0],{type:'input',x:0});
    sendPosition(c,send,1200);
    assert.equal(sent.at(-1).x,c.x);
    const count = sent.length;
    sendPosition(c,send,3000);
    assert.equal(sent.length,count);
    c.x = -.23;
    sendPosition(c,send,3001);
    assert.equal(sent.at(-1).x,-.23);
  }
});

test('motion stops at the table, net and both paddles, and freezes on packet loss', () => {
  const table = pair([0,.085,.4],[0,.04,.5]);
  assert.ok(Math.abs(renderFrame(table,1100).ball[1]-.02)<1e-8);
  for (const dir of [1,-1]) {
    const net = pair([0,.12,-.16*dir],[0,.12,-.04*dir]);
    assert.ok(Math.abs(renderFrame(net,1090).ball[2])<1e-8);
    const pad = pair([0,.25,1.2*dir],[0,.25,1.32*dir]);
    assert.equal(renderFrame(pad,1090).ball[2],dir*1.375);
  }
  assert.deepEqual(renderFrame(table,1100),renderFrame(table,5000));
  assert.deepEqual(table.ball,[0,.04,.5]);
});

test('a new hit, delayed connection, clock reset or break discards stale velocity', () => {
  const prev = pair([0,.25,1.1],[0,.25,1.25]);
  for (const [frame,time] of [
    [packet(1.08,[0,.23,1.34],1,2),1080],
    [packet(1.08,[0,.23,1.33]),1310],
    [packet(.04,[0,.2,1.1]),1080],
    [{phase:'break', t:1.08,ball:[0,.25,1.38]},1080],
  ]) {
    const next = receivedFrame(prev,frame,time);
    assert.strictEqual(renderFrame(next,time+30),next);
  }
  const toss = receivedFrame(prev,{phase:'toss',t:2,left:.02,ball:[0,.32,1.48]},2000);
  const held = renderFrame(toss,2100);
  assert.equal(held.phase,'toss');
  assert.equal(held.left,0);
  assert.equal(held.ball[1],.29);
});

test('local racket follows bot smoothing and remote positions stay independent', () => {
  let state = { t:0, player:{x:0}, bot:{x:0} };
  for (let i=1;i<=3;i++) {
    const next={t:i/60,player:{x:.05},bot:{x:.05}};
    smoothCourt(next,state,1/60,true);
    state=next;
  }
  assert.ok(state.player.x>.045 && state.player.x<.05);
  assert.ok(state.bot.x<state.player.x);
});

test('rendering a jittery rally improves tracking without mutating any server snapshot', () => {
  for (const hz of [60,120]) {
    let frame, shown, old=0, error=0, baseline=0, now=0, i=0;
    for(let n=0;n<2*hz;n++) {
      now=n*1000/hz;
      while (now>=i*40+[0,4,9,1,19][i%5]) {
        const t=i*.04;
        frame=receivedFrame(frame,packet(t,[0,.3,t-1]),i*40+[0,4,9,1,19][i%5]);
        i++;
      }
      const next=renderFrame(frame,now);
      const state={t:next.t,ball:{z:next.ball[2]}};
      smoothCourt(state,shown,1/hz,false);
      shown=state;
      old=frame.ball[2]+(old-frame.ball[2])*Math.exp(-32/hz);
      if(n>hz/2) {
        error+=Math.abs(now/1000-1-state.ball.z);
        baseline+=Math.abs(now/1000-1-old);
      }
    }
    assert.ok(error<baseline*.6);
  }
  for(const Room of [Match, CombatRoom]) for(const size of [2,4]) {
    const match = Room === Match ? new Match(size,5) : new CombatRoom(size);
    if(match.phase==='draft') match.advance(18);
    match.serve(0);
    let prev;
    for(let j=0;j<100;j++){
      match.advance(.04);
      const frame=match.frame(), original=structuredClone(frame);
      prev=receivedFrame(prev,frame,j*40);
      for(const d of [0,16,33,60]){
        const sample=renderFrame(prev,j*40+d);
        assert.ok(sample.ball.every(Number.isFinite));
        assert.equal(sample.turn,frame.turn);
        assert.equal(sample.hits,frame.hits);
        assert.equal(sample.phase,frame.phase);
      }
      assert.deepEqual(frame,original);
    }
  }
});
