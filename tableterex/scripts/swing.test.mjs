import test from 'node:test';
import assert from 'node:assert/strict';
import { startStroke, trackStroke, strokePosition } from '../src/app/play/strokes.mjs';
import { commitFlick, receivedFrame, renderFrame, sendPosition } from '../src/app/play/onlineMotion.mjs';
import { Rally } from '../src/app/play/simulation.mjs';
import { Duel } from '../src/app/play/combatEngine.mjs';
import { createRun, launch } from '../src/app/play/combat.mjs';
import { Match } from '../../worker-rally/match.mjs';
import { CombatRoom } from '../../worker-rally/combat.mjs';

test('recent gesture is independent of touch size and frame rate, and fades after a hold', () => {
  for (const size of [375, 1080]) for (const hz of [30, 60, 144, 240]) {
    const event = (timeStamp, x, y) => ({ timeStamp, clientX: x * size, clientY: y * size });
    const p = startStroke(event(0,0,0), size, .1);
    for (let i = 1; i < hz / 5; i++) {
      const t = i * 1000 / hz;
      trackStroke(p, event(t,t/1200,-t/1300));
    }
    const shot = trackStroke(p, event(200,200/1200,-200/1300));
    assert.ok(Math.abs(shot.angle - 2/3) < .001);
    assert.equal(shot.kind,'Loop');
    assert.equal(trackStroke(p,event(325,200/1200,-200/1300)).angle,0);
    assert.equal(trackStroke(p,event(390,0,.1)).kind,'Push');
    assert.equal(trackStroke(p,event(490,0,0)).kind,'Smash');
    assert.equal(trackStroke(p,event(950,.12,0)).angle,1);
    assert.ok(strokePosition(p,.25,70) < .15);
    assert.equal(strokePosition(p,.25,155),.25);
  }
});

test('a timed solo flick beats the opposite contact offset in both modes', () => {
  for (const combat of [false,true]) for (const angle of [-1,1]) {
    const options = {mode:'match',level:0,style:'Dev',hand:1,limit:5,best:1,interval:1,seed:35};
    const g = combat ? new Duel(createRun(12),options) : new Rally(options);
    if (combat) launch(g.r,1,null);
    g.phase = 'live';
    g.side = 1;
    Object.assign(g.ball,{x:0,y:.22,z:1.35,vz:5,vx:0,vy:0,spin:0});
    g.player.x = .06*angle;
    g.swing(combat ? 'Drive' : .55,angle);
    g.time += .065;
    g.strike(combat ? 0 : 1,-g.player.x);
    assert.ok(g.ball.vx*angle > 1 && g.ball.sideSpin*angle < 0);
  }
});

test('full flicks land on the intended side from all seats and contact heights', () => {
  for (const size of [2,4]) for (let seat = 0; seat < size; seat++) {
    for (const angle of [-1,1]) for (const y of [.08,.25,.46]) {
      const depths = {};
      for (const kind of ['Drive','Smash','Loop','Push']) {
        const m = new Match(size,11,seat);
        const dir = seat % 2 ? -1 : 1;
        m.phase = 'live';
        m.hits = 1;
        Object.assign(m.ball,{x:0,y,z:dir*1.38});
        m.input(seat,0,true,{kind,angle,hit:1});
        m.strike(false);
        assert.equal(Math.sign(m.ball.sideSpin), -angle);
        assert.equal(Math.sign(dir*m.ball.spin), kind === 'Push' ? 1 : -1);
        for (let i=0; i<200 && !m.bounces && m.phase === 'live'; i++) m.step();
        assert.equal(m.bounces,1);
        assert.ok(m.ball.x * angle * dir > .5 && Math.abs(m.ball.x) < m.table.half);
        depths[kind] = -dir * m.ball.z;
      }
      assert.ok(depths.Push < depths.Drive && depths.Drive < depths.Smash);
    }
  }
});

test('the room validates swing turn, timing and direction', () => {
  const m = new Match(2,11);
  m.phase = 'live';
  m.input(1,0,true,{angle:1});
  m.input(0,0,true,{hit:12});
  assert.ok(m.pads.every(p => p.swing < 0));
  m.input(0,0,true,{angle:24,kind:'invalid'});
  m.input(0,0,true,{angle:-1,kind:'Push'});
  assert.equal(m.pads[0].angle,1);
  assert.equal(m.returnStroke(m.pads[0]),'Drive');
  m.advance(.24);
  assert.equal(m.returnStroke(m.pads[0]),'Block');
});

test('only a committed flick gets an early send; congested moves retry only the latest target', () => {
  const frame = {phase:'live',motion:{at:100,lead:40},ball:[0,.1,.97],v:[0,0,5,0,0,0,1]};
  assert.equal(commitFlick(frame,{kind:'Drive',angle:.7},103),true);
  assert.equal(commitFlick(frame,{kind:'Drive',angle:0},103),false);
  assert.equal(commitFlick(frame,{kind:'Smash'},175),false);
  const c = {x:.1}, sent = [];
  sendPosition(c,()=>false,1,true);
  c.x = .2;
  sendPosition(c,m=>sent.push(m.x),4,true);
  c.x = .3;
  sendPosition(c,m=>sent.push(m.x),15,true);
  sendPosition(c,m=>sent.push(m.x),25,true);
  assert.deepEqual(sent,[.2,.3]);
});

test('compact frames reproduce full room state including flips, upgrades and scoring', () => {
  for (const size of [2,4]) for (const combat of [false,true]) {
    const m = combat ? new CombatRoom(size) : new Match(size,11);
    if (combat) m.advance(18);
    let key, previous, before = 0, after = 0;
    for (let i=0; i<250; i++) {
      if (combat && i===2) m.dispatch(0,{type:'arm',slot:0});
      if (combat && i===5) m.dispatch(0,{type:'flip'});
      if (m.phase==='serve' && i>9) m.serve(m.server);
      if (m.phase==='live') m.input(m.turn, i<130 ? m.ball.x*(m.turn%2 ? -1 : 1) : -.88,false);
      m.advance(.04);
      const full = JSON.parse(JSON.stringify(m.frame()));
      const next = m.motionKey();
      const { t,left,ball,pads,v } = m.motionFrame();
      const payload = JSON.stringify(key && key===next ? [t,left,ball,pads,v] : full);
      previous = receivedFrame(previous,JSON.parse(payload),i*40,35);
      assert.deepEqual({...previous,motion:undefined,v:previous.v ?? undefined},
        {...full,motion:undefined,v:full.v});
      before += JSON.stringify({...full,v:undefined}).length;
      after += payload.length;
      key = next;
    }
    console.log(combat?'Combat':'Classic',size,'players, payload savings',Math.round(100*(1-after/before))+'%');
    assert.ok(after < before*.6);
  }
});

test('80 ms round trip plus jitter, comparing displayed and authoritative positions', () => {
  const m = new Match(2,11);
  m.serve(0);
  const queue = [];
  let old, current, count=0, legacy=0, predicted=0;
  for (let now=0;now<=8000;now+=10) {
    if (m.phase==='serve') m.serve(m.server);
    if (m.phase==='live') {
      const localX = m.ball.x*(m.turn%2 ? -1 : 1);
      const swing = m.bounces===1 && Math.abs(m.ball.z)>.99;
      m.input(m.turn,localX,swing,{kind:'Loop',angle:.36});
    }
    m.advance(.01);
    if (now%40===0) queue.push({frame:m.frame(),arrival:now+40+[0,7,18,2,12][now/40%5]});
    if (queue.length && queue[0].arrival<=now) {
      const {frame,arrival} = queue.shift();
      old = receivedFrame(old,{...frame,v:undefined},arrival);
      current = receivedFrame(current,frame,arrival,40);
    }
    if (m.phase!=='live' || current?.phase!=='live') continue;
    const error = f => {
      const [x,y,z] = renderFrame(f,now).ball;
      return Math.hypot(x-m.ball.x,y-m.ball.y,z-m.ball.z);
    };
    legacy += error(old);
    predicted += error(current);
    count++;
    const snapshot = structuredClone(current);
    assert.deepEqual(renderFrame(current,now+300).ball,renderFrame(current,now+750).ball);
    assert.deepEqual(current,snapshot);
  }
  console.log(count,'samples, mean error (cm)',(100*legacy/count).toFixed(1),'->',(100*predicted/count).toFixed(1));
  assert.ok(count>400 && predicted < legacy*.5);
});

test('no click plays a safe defensive block; left click steers left/right and up/down', () => {
  // Classic NO CLICK: even on a hard smash and fast mouse sweep, returns safely with low power/spin
  const gBlock = new Rally({ mode: 'match', level: 0, style: 'Dev', hand: 1, limit: 5, best: 1, interval: 1, seed: 7 });
  gBlock.phase = 'live'; gBlock.side = 1;
  Object.assign(gBlock.ball, { x: 0, y: .22, z: 1.35, vz: 8.2, vx: 0, vy: 0, spin: -120 });
  gBlock.player.x = .08;
  gBlock.player.sweep = 2.5;
  gBlock.player.brush = 2.0;
  gBlock.strike(1, -0.08);
  assert.ok(Math.abs(gBlock.ball.vz) <= 4.75, `No-click block should stay gentle: vz=${gBlock.ball.vz}`);
  assert.ok(Math.abs(gBlock.ball.spin) <= 45, `No-click block should stay calm: spin=${gBlock.ball.spin}`);
  assert.ok(Math.abs(gBlock.ball.sideSpin) <= 35, `No-click block should not curve wildly: sideSpin=${gBlock.ball.sideSpin}`);

  // Classic LEFT CLICK: horizontal sweep steers right/left; up/down sets Loop/Push spin
  for (const dir of [-1, 1]) {
    const g = new Rally({ mode: 'match', level: 0, style: 'Dev', hand: 1, limit: 5, best: 1, interval: 1, seed: 7 });
    g.phase = 'live'; g.side = 1;
    Object.assign(g.ball, { x: 0, y: .22, z: 1.35, vz: 5, vx: 0, vy: 0, spin: 0 });
    g.player.x = .08 * dir;
    g.player.sweep = 2.0 * dir;
    g.swing(0.7, 0, 'Drive');
    g.time += 0.065;
    g.strike(1, -g.player.x);
    assert.ok(g.ball.vx * dir > 0.5, `Classic clicked sweep dir=${dir} vx=${g.ball.vx}`);
    assert.ok(g.ball.sideSpin * dir < 0, `Classic clicked sweep dir=${dir} sideSpin=${g.ball.sideSpin}`);
  }
  const gUp = new Rally({ mode: 'match', level: 0, style: 'Dev', hand: 1, limit: 5, best: 1, interval: 1, seed: 7 });
  gUp.phase = 'live'; gUp.side = 1;
  Object.assign(gUp.ball, { x: 0, y: .22, z: 1.35, vz: 5, vx: 0, vy: 0, spin: 0 });
  gUp.swing(0.7, 0.3, 'Loop'); gUp.time += 0.065; gUp.strike(1, 0);
  const gDown = new Rally({ mode: 'match', level: 0, style: 'Dev', hand: 1, limit: 5, best: 1, interval: 1, seed: 7 });
  gDown.phase = 'live'; gDown.side = 1;
  Object.assign(gDown.ball, { x: 0, y: .22, z: 1.35, vz: 5, vx: 0, vy: 0, spin: 0 });
  gDown.swing(0.7, 0, 'Push'); gDown.time += 0.065; gDown.strike(1, 0);
  assert.ok(gUp.ball.spin < -100, `Classic Loop should give topspin: ${gUp.ball.spin}`);
  assert.ok(gDown.ball.spin > 40, `Classic Push should give backspin: ${gDown.ball.spin}`);

  // Combat NO CLICK: fast hover stays a safe defensive Block (no attack power/curve)
  const cBlock = new Duel(createRun(12), { mode: 'match', level: 0, style: 'Dev', hand: 1, limit: 5, best: 1, interval: 1, seed: 9 });
  launch(cBlock.r, 1, null); cBlock.phase = 'live'; cBlock.side = 1;
  Object.assign(cBlock.ball, { x: 0, y: .22, z: 1.35, vz: 8.2, vx: 0, vy: 0, spin: 0 });
  cBlock.player.sweep = 2.5;
  cBlock.strike(0, 0);
  assert.ok(Math.abs(cBlock.ball.sideSpin) < 1, `Combat no-click block should have zero curve: ${cBlock.ball.sideSpin}`);
  assert.ok(Math.abs(cBlock.ball.spin) <= 30, `Combat no-click block should stay gentle: ${cBlock.ball.spin}`);

  // Combat LEFT CLICK: Loop & Push & angled Drive all follow click stroke
  const cUp = new Duel(createRun(12), { mode: 'match', level: 0, style: 'Dev', hand: 1, limit: 5, best: 1, interval: 1, seed: 9 });
  launch(cUp.r, 1, null); cUp.phase = 'live'; cUp.side = 1;
  Object.assign(cUp.ball, { x: 0, y: .22, z: 1.35, vz: 5, vx: 0, vy: 0, spin: 0 });
  cUp.swing('Loop', 0.4); cUp.time += 0.065; cUp.strike(0, 0);
  assert.ok(cUp.ball.spin < -100, `Combat Loop should give topspin: ${cUp.ball.spin}`);

  const cDown = new Duel(createRun(12), { mode: 'match', level: 0, style: 'Dev', hand: 1, limit: 5, best: 1, interval: 1, seed: 9 });
  launch(cDown.r, 1, null); cDown.phase = 'live'; cDown.side = 1;
  Object.assign(cDown.ball, { x: 0, y: .22, z: 1.35, vz: 5, vx: 0, vy: 0, spin: 0 });
  cDown.swing('Push', 0); cDown.time += 0.065; cDown.strike(0, 0);
  assert.ok(cDown.ball.spin > 40, `Combat Push should give backspin: ${cDown.ball.spin}`);
});
