import test from "node:test";
import assert from "node:assert/strict";
import * as c from "../src/app/play/combat.mjs";
import { Duel } from "../src/app/play/combatEngine.mjs";
import { startRoad, travel, nodes } from "../src/app/play/road.mjs";
import { startMatch } from "../src/app/play/momentum.mjs";
import { chooseMutation, mutations, mutationOf, restoreMutations } from "../src/app/play/mutations.mjs";

const ball = x => ({x, y:.02, z:1, vx:0, vy:2, vz:5});
function rally(i, name, tag = null) {
  const r = c.createRun(88);
  startRoad(r);
  startMatch(r);
  r.road.blade = null;
  r.road.foe = {};
  r.team[1].FH = "Standard";
  Object.assign(r.road.match, {
    mutation: i ? "Iron Shell" : name,
    rivalMutation: i ? name : "Iron Shell",
  });
  c.begin(r);
  c.launch(r, 1 - i, tag);
  const serve = ball(.1);
  c.land(r, serve);
  r.serveBall = serve;
  return r;
}
function hit(r, x = .1, stroke = "Drive", perfect = false) {
  const b = ball(x);
  c.contact(r, 1 - r.shot.i, "FH", stroke, 5, 6, b, perfect);
  c.land(r, b);
  c.land(r, b); // repeated physics callback must have no effect
  return b;
}
function bonus(r, winner) {
  c.settle(r, winner, "Winner");
  return r.result.bonus;
}
const close = (a,b) => assert.ok(Math.abs(a-b) < 1e-6, a+" vs "+b);

for (const i of [0, 1]) {
  const side = i ? "rival" : "player";
  test(side + " · Thunderstorm and Fast Start reward opposite rally lengths", () => {
    for (const [name, early, late] of [["Thunderstorm",-3,6],["Fast Start",7,-5]]) {
      const r = rally(i, name);
      hit(r);
      assert.equal(bonus(structuredClone(r),i),early);
      for (let n=0;n<4;n++) hit(r);
      assert.equal(bonus(r,i),late);
      c.begin(r);
      assert.deepEqual(r.mutationHits,[0,0]);
    }
  });
  test(side + " · Vampire Bat needs a perfect block, heals once and costs damage", () => {
    const r = rally(i, "Vampire Bat"), p = r.team[i];
    p.hp -= 10;
    hit(r,.1,"Block");
    assert.equal(p.hp,p.max-10);
    hit(r);
    hit(r,.1,"Block",true);
    assert.equal(p.hp,p.max-3);
    hit(r);
    hit(r,.1,"Block",true);
    assert.equal(p.hp,p.max);
    assert.equal(bonus(r,i),-4);
  });
  test(side + " · Meteor Strike, Iron Shell and Long Arms change reach and trade power", () => {
    const reach = r => c.reachFor(r,i,"Standard",.102);
    let r = rally(i,"Meteor Strike");
    close(reach(r),.09);
    const smash = hit(r,-.5,"Smash");
    close(smash.vz,5.7);
    close(smash.vx,-1.1);
    r = rally(i,"Iron Shell");
    close(reach(r),.087);
    hit(r); hit(r); hit(r);
    assert.equal(r.team[i].shield,7);
    r = rally(i,"Long Arms");
    close(reach(r),.122);
    hit(r);
    assert.equal(bonus(r,i),-5);
  });
  test(side + " · Time Warp affects powered incoming and own returns, Sidewinder alternates", () => {
    const r = rally(i,"Time Warp","Fire");
    close(r.serveBall.vz,4.68);
    close(hit(r).vz,4.6);
    close(hit(r).vz,5);
    const s = rally(i,"Sidewinder");
    const left = hit(s);
    close(left.vy,2.3);
    close(left.vx,i ? 1.25 : -1.25);
    hit(s);
    close(hit(s).vx,-left.vx);
  });
  test(side + " · Deadeye rewards the edge, Glass Cannon increases damage both ways", () => {
    for (const [x, expected] of [[.451,9],[.45,-4]]) {
      const r = rally(i,"Deadeye");
      hit(r,x);
      assert.equal(bonus(r,i),expected);
    }
    const g = rally(i,"Glass Cannon");
    assert.equal(bonus(structuredClone(g),1-i),5);
    hit(g);
    assert.equal(bonus(g,i),7);
  });
  test(side + " · Second Wind and Icebreaker trigger once and increase incoming damage", () => {
    const r = rally(i,"Second Wind"), p = r.team[i];
    p.hp = 10;
    hit(r); hit(r); hit(r);
    assert.equal(p.hp,16);
    hit(r);
    assert.equal(bonus(r,1-i),3);
    const s = rally(i,"Icebreaker"), q = s.team[i];
    q.burn = q.poison = q.frost = 2;
    hit(s);
    assert.equal(q.burn+q.poison+q.frost,0);
    q.burn = 1;
    hit(s); hit(s);
    assert.equal(q.burn,1);
    hit(s);
    assert.equal(bonus(s,1-i),4);
  });
}
test("every rival roll is reachable, stable on reload and dormant until selection", () => {
  const rolls = new Set();
  for(let seed=0;seed<500;seed++) {
    const r = c.createRun(seed);
    startRoad(r);
    startMatch(r);
    c.begin(r);
    const m = r.road.match;
    m.choices = ["Time Warp","Meteor Strike","Thunderstorm"];
    restoreMutations(r);
    assert.equal(m.choices.length,12);
    assert.equal(m.choices[0],"Time Warp");
    assert.equal(mutationOf(r,1),undefined);
    rolls.add(m.rivalMutation);
    const copy = JSON.parse(JSON.stringify(r));
    chooseMutation(copy,"Sidewinder");
    assert.equal(mutationOf(copy,1),m.rivalMutation);
    assert.equal(copy.ai,r.ai);
    assert.equal(copy.draft,r.draft);
    startMatch(copy);
    assert.equal(mutationOf(copy,1),undefined);
  }
  assert.deepEqual(rolls,new Set(Object.keys(mutations)));
});
test("a rival can actually play a perfect Vampire block and a Meteor smash", () => {
  for (const name of ["Vampire Bat","Meteor Strike"]) {
    const r = c.createRun(88);
    startRoad(r);
    r.road.path = ["0-0-1","0-1-1"];
    travel(r,nodes(r).find(n=>n.step===2 && n.kind==="club").id);
    const g = new Duel(r,{player:"Kai",hand:1});
    Object.assign(r.road.match,{mutation:"Deadeye",rivalMutation:name});
    c.launch(r,0,null);
    c.land(r,ball(.1));
    Object.assign(g.ball,ball(.1),{z:-1.4,spin:0});
    g.strike(1,0);
    if (name==="Meteor Strike") assert.equal(r.shot.smash,true);
    else assert.ok(r.shot.perfect && r.shot.stroke==="Block");
  }
});
