import test from "node:test";
import assert from "node:assert/strict";
import * as road from "../src/app/play/road.mjs";
import * as combat from "../src/app/play/combat.mjs";
import { Duel } from "../src/app/play/combatEngine.mjs";
import { target, targetX, shift, roomStatus } from "../src/app/play/encounters.mjs";

function run(seed=53) {
  const r = combat.createRun(seed);
  road.startRoad(r);
  return r;
}

function match(room) {
  const r = road.exhibition(run(), room);
  new Duel(r, {player:"Mira", hand:1});
  r.road.foe.rule = null;
  r.team[0].BH = r.team[1].BH = "Standard";
  combat.launch(r,1,null);
  combat.land(r,{x:0,z:.8,vy:2,vz:5});
  return r;
}

function bounce(r, x=0, z=-1) {
  const i = 1-r.shot.i;
  const b = {x,z,vx:0,vy:2,vz:i ? 5 : -5};
  combat.contact(r,i,"BH","Block",5,5,b);
  combat.land(r,b);
  combat.land(r,b);
  return b;
}

test("each district advertises every room and practice never advances the saved run", () => {
  for (let seed=1;seed<21;seed++) {
    const r = run(seed);
    for (let area=0;area<5;area++) {
      const keys = road.nodes(r,area).map(road.encounter).filter(Boolean);
      assert.deepEqual(new Set(keys), new Set(Object.keys(road.encounters)));
    }
    const before = structuredClone(r);
    for (const key of Object.keys(road.encounters)) {
      const demo = road.exhibition(r,key);
      new Duel(demo, {hand:1,player:"Rex"});
      assert.equal(demo.road.match.event,key);
      assert.ok(roomStatus(demo));
    }
    assert.deepEqual(r,before);
  }
});

test("gold target switches ends, pays once per return, and stops minting at 15", () => {
  const r = match("gold"), x = targetX(r), shield = r.team[0].shield;
  bounce(r,x,target.z);
  assert.equal(r.coins,3);
  assert.equal(r.team[0].shield,shield+5);
  assert.equal(targetX(r),-x);
  bounce(r);
  bounce(r,x,target.z);
  assert.equal(r.coins,4);
  for(let i=0;i<6;i++) {
    bounce(r);
    bounce(r,targetX(r),target.z);
  }
  assert.equal(r.coins,15);
  assert.equal(r.road.match.gold,15);
});

test("underground boosts speed on return four and caps bonus damage", () => {
  const r = match("underground");
  assert.equal(combat.pot(r),15);
  for(let i=1;i<=10;i++) {
    const b=bounce(r);
    assert.ok(Math.abs(Math.abs(b.vz)-(i<4 ? 5 : 5.6))<1e-6);
    assert.equal(combat.pot(r)-combat.pot({...r,road:null,lap:0}),Math.min(16,2*i));
  }
});

test("mystery bounces cycle predictably across checkpoints", () => {
  const r = match("mystery");
  const effects=new Set();
  for(let i=0;i<3;i++) {
    r.point=i;
    const k=shift(r);
    effects.add(k);
    const b=bounce(r);
    assert.equal(b.vx,[-.72,.72,0][k]);
    assert.equal(b.vy,k===2 ? 2.48 : 2);
    assert.equal(shift(JSON.parse(JSON.stringify(r))),k);
  }
  assert.equal(effects.size,3);
});

test("survival grants shield every five shared returns", () => {
  const r=match("survival"), initial=r.team[0].shield;
  for(let i=1;i<=15;i++) {
    bounce(r);
    assert.equal(r.team[0].shield,initial+5*Math.floor(i/5));
    assert.equal(!!r.road.match.survived,i===15);
  }
});

test("cursed duel is optional, heals either winner and gives one relic on victory", () => {
  for (const winner of [0,1]) {
    const r=run();
    r.road.path=["0-0-1","0-1-1","0-2-1"];
    const shop=road.nodes(r).find(n=>n.kind==="shop");
    road.travel(r,shop.id,2);
    assert.equal(r.road.match.event,"cursed");
    combat.begin(r);
    combat.launch(r,winner,null);
    r.team[winner].hp-=16;
    r.team[1-winner].hp=1;
    combat.settle(r,winner,"Winner");
    assert.equal(r.result.heal,6);
    road.claim(r);
    road.claim(r);
    assert.equal(r.road.relics.length,winner ? 0 : 1);
    if (!winner) {
      road.bank(r);
      assert.equal(road.complete(r),4);
    }
  }
});
