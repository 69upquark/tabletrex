import test from "node:test";
import assert from "node:assert/strict";
import * as c from "../src/app/play/combat.mjs";
import { Duel } from "../src/app/play/combatEngine.mjs";
import { kits } from "../src/app/play/combatKits.mjs";
import { bases, fused, fusionKey, powers, possible, fuseSlots } from "../src/app/play/fusion.mjs";

const ball = () => ({ x: .55, z: 1, vx: 0, vz: 5, vy: 2 });
function shot(tag, lap = 0) {
  const r = c.createRun(21);
  r.lap = lap;
  r.team[0].hp = 50;
  r.pocket = [tag];
  r.loaded = 0;
  c.begin(r);
  c.launch(r);
  return r;
}

test("eight kits and every ordered pair have a distinct name, tint and effect", () => {
  assert.deepEqual(Object.keys(kits), bases);
  assert.equal(bases.length, 8);
  for (const field of [0,1,2])
    assert.equal(new Set(Object.values(fused).map(e => e[field])).size, 64);
  const effects = Object.keys(fused).map(id => JSON.stringify(powers[id], Object.keys(powers[id]).sort()));
  assert.equal(new Set(effects).size, 64);
  for (const first of bases) for (const second of bases) {
    const id = fusionKey(first,second);
    const pocket = [second,first];
    assert.equal(fuseSlots(pocket,1,0),0);
    assert.deepEqual(pocket,[id]);
    assert.deepEqual(c.recipes[id],[first,second]);
    const r = shot(id);
    const b = ball();
    c.land(r,b);
    assert.ok(Object.values(b).every(Number.isFinite));
    assert.deepEqual(r.enchants[0],powers[id]);
    c.contact(r,1,"FH","Block",6,5,b);
    c.land(r,ball());
    c.contact(r,0,"FH","Smash",7,9,b);
    c.land(r,ball());
    c.settle(r,0,"Winner");
    assert.ok(r.team.every(p => p.hp >= 0 && p.hp <= p.max));
    assert.equal(r.pocket.length,0);
    assert.ok(Number.isFinite(r.result.loss));
  }
});

test("a starter can change kit before play, then preview, fuse, save and replay a let", () => {
  const r = c.createRun();
  c.selectKit(r,kits.Echo,"Echo","Ice");
  c.selectKit(r,kits.Gale,"Gale","Fire");
  assert.equal(r.team[0].BH,"Standard");
  const g = new Duel(r, {});
  g.fuse(1,0);
  assert.equal(c.charge(r),"FireGale");
  const copy = new Duel(JSON.parse(JSON.stringify(r)), {});
  assert.equal(c.charge(copy.r),"FireGale");
  c.launch(r);
  c.letServe(r);
  assert.deepEqual(r.pocket,["FireGale"]);
  c.launch(r);
  const b = ball();
  c.land(r,b);
  assert.equal(b.vx,1.45);
  c.settle(r,0,"Ace");
  assert.equal(r.team[1].heat,5);
  assert.equal(r.pocket.length,0);
});

test("self-fusion needs two copies, fused charges cannot be recycled, workshop pays once", () => {
  const pocket = ["Fire","Steam","Ice"];
  assert.deepEqual(possible(pocket),["Steam","IceFire"]);
  for (const [i,j] of [[0,0],[0,1],[-1,0],[0,4],[0,.5]]) assert.equal(fuseSlots(pocket,i,j),-1);
  const r = c.createRun();
  r.phase = "route";
  c.stop(r,"workshop");
  c.advance(r,"FireFire");
  c.advance(r,"FireFire");
  assert.equal(r.coins,2);
  assert.equal(r.pocket[0],"FireFire");
  assert.equal(r.pocket.length,2);
});

test("rally rewards, shields, cleanse, silence, healing and switching faces interact", () => {
  const r = shot("BloomBloom");
  r.team[0].burn = 2;
  c.land(r,ball());
  assert.equal(r.team[0].hp,62);
  assert.equal(r.team[0].burn,0);
  assert.equal(r.team[0].shield,6);
  r.team[0].BH = "Prism";
  for (const face of ["FH","BH"]) {
    c.contact(r,1,"FH","Block",5,5,ball());
    c.land(r,ball());
    c.contact(r,0,face,"Block",5,5,ball());
    c.land(r,ball());
  }
  assert.equal(r.chain[0],6);
  assert.ok(bases.includes(c.rallyCharge(r,[])));
  assert.equal(c.rallyCharge(r,bases.slice(0,4)),undefined);
  const s = shot("VoltIce");
  s.team[1].BH = "Lotus";
  c.land(s,ball());
  c.contact(s,1,"BH","Block",4,5,ball());
  assert.equal(s.team[1].shield,0);
  assert.equal(s.team[1].hp,74);
  assert.equal(s.shot.tag,null);
});

test("challenge laps preserve builds and rotate six rules with real combat effects", () => {
  const r = c.createRun();
  c.toggleTrial(r);
  assert.equal(r.team[1].hp,100);
  c.toggleTrial(r);
  assert.equal(r.team[1].hp,80);
  r.phase = "won";
  r.floor = 5;
  r.team[0].FH = "Cyclone";
  r.team[0].hp = 10;
  c.climb(r);
  assert.equal(r.team[0].hp,100);
  assert.equal(r.team[0].FH,"Cyclone");
  assert.equal(r.floor,0);
  assert.equal(r.lap,1);
  for (const i of c.floors.keys()) assert.ok(c.recipes[c.rivalFor(r,i).element]);
  const b = ball();
  c.land(shot(null,1),b);
  assert.ok(b.vz > 5);
  assert.equal(shot(null,2).team[1].shield,7);
  c.land(shot(null,3),b);
  assert.notEqual(b.vx,0);
  const recovery = shot("BloomBloom",4);
  c.land(recovery,ball());
  assert.equal(recovery.team[0].hp,56);
  assert.equal(c.pot(shot(null,5)),25);
  assert.equal(c.rivalFor(shot(null,6)).cadence,1);
});
