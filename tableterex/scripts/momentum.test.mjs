import test from "node:test";
import assert from "node:assert/strict";
import * as combat from "../src/app/play/combat.mjs";
import * as road from "../src/app/play/road.mjs";
import { Duel } from "../src/app/play/combatEngine.mjs";
import { kits } from "../src/app/play/combatKits.mjs";
import { activeBuilds, bossStage, chooseMutation, equipped, experience, frenzy, linkBuilds,
  selectedShot, startMatch, toggleGear } from "../src/app/play/momentum.mjs";

function newRun(seed = 88) {
  const r = combat.createRun(seed);
  combat.selectKit(r, kits.Fire, "Fire", "Ice");
  road.startRoad(r);
  return r;
}
function fight(step = 2, variant = 0, seed = 88) {
  const r = newRun(seed);
  r.road.path = Array(step).fill(Math.floor(step / 8) + "-" + (step % 8 - 1) + "-1");
  road.travel(r, road.nodes(r).find(n => n.step === step % 8).id, variant);
  return new Duel(r, {hand: 1, player: "Kai"});
}
const ball = () => ({ x: .3, z: 1, y: .02, vx: 0, vz: 5, vy: 2 });
function bounce(r, i, stroke = "Block", perfect = false) {
  const b = ball();
  combat.contact(r, i, "BH", stroke, 5, 6, b, perfect);
  combat.land(r, b);
  combat.land(r, b);
  return b;
}
test("Frenzy counts legal personal returns once, empowers the next ball and clears at a new rally", () => {
  const g = fight(), r = g.r;
  r.team[1].hp = r.team[1].max = 200;
  combat.launch(r, 1, null);
  combat.land(r, ball());
  assert.equal(r.combo, 0);
  for (let n = 1; n <= 12; n++) {
    r.road.charge = 0;
    bounce(r, 0);
    assert.equal(r.combo, n);
    assert.equal(frenzy(n), [3,5,8,12].filter(t => n >= t).length);
    assert.equal(r.road.charge, n === 12 ? 4 : n >= 5 ? 2 : 1);
    if (n === 9) assert.equal(r.team[1].frost, 2);
    bounce(r, 1);
  }
  g.strike(0, 0);
  assert.ok(r.shot.tech);
  assert.equal(r.road.charge, 4);
  combat.land(r, ball());
  combat.settle(r, 0, "Winner");
  assert.equal(r.shot.tag, "Fire");
  assert.equal(r.result.mult, 2 * 1.1); // Fire and Frenzy stack.
  combat.begin(r);
  assert.equal(r.combo, 0);
});
test("second tap in the falling window shields only after a legal serve", () => {
  const g = fight(0);
  g.swing();
  g.swing();
  assert.equal(g.timedServe, false);
  while (g.ball.vy >= 0 || g.ball.y > .51) g.step();
  g.swing();
  assert.ok(g.timedServe);
  const shield = g.r.team[0].shield;
  for(let i=0; i<500 && !g.r.shot?.legal; i++) g.step();
  assert.equal(g.r.team[0].shield, shield + 6);
  assert.equal(g.r.combo, 0);
});
test("a perfect block reflects chip and a perfect smash rewards a timed follow-up", () => {
  const {r} = fight();
  r.team[0].shield = 0;
  r.road.charge = 0;
  combat.launch(r, 1, "Volt");
  combat.land(r, ball());
  bounce(r, 0, "Block", true);
  assert.equal(r.team[0].hp, 100);
  assert.ok(r.shot.reflect);
  assert.equal(r.shot.tag, "Volt");
  bounce(r, 1);
  bounce(r, 0, "Smash", true);
  assert.equal(r.techBonus, 12);
  assert.equal(r.perfectStreak, 2);
  assert.equal(r.road.charge, 3);
});
test("one deterministic mutation choice survives a checkpoint, expires with the match and skips the opener", () => {
  for (const step of [0, 2]) {
    const {r} = fight(step);
    combat.launch(r);
    r.team[1].hp = 25;
    combat.settle(r, 0, "Winner");
    const saved = JSON.parse(JSON.stringify(r));
    const choices = saved.road.match.choices;
    if (!step) { assert.equal(choices, undefined); continue; }
    assert.equal(new Set(choices).size, 12);
    chooseMutation(saved, "invalid");
    assert.deepEqual(saved.road.match.choices, choices);
    const game = new Duel(saved, {player:"Kai",hand:1});
    chooseMutation(game.r, choices[0]);
    chooseMutation(game.r, choices[1]);
    assert.equal(saved.road.match.mutation, choices[0]);
    assert.equal(saved.road.match.choices, undefined);
    startMatch(saved);
    assert.equal(saved.road.match.mutation, undefined);
  }
});
test("the original four mutations still trigger on legal landings", () => {
  const {r} = fight(), m = r.road.match;
  m.mutation = "Time Warp";
  combat.launch(r, 1, "Fire");
  const b = ball();
  combat.land(r, b);
  assert.ok(Math.abs(b.vz - 4.68) < 1e-6);
  r.team[0].hp = 60;
  m.mutation = "Vampire Bat";
  bounce(r, 0, "Block", true);
  assert.equal(r.team[0].hp, 67);
  bounce(r, 1);
  m.mutation = "Meteor Strike";
  const meteor = bounce(r, 0, "Smash");
  assert.ok(meteor.vz > 5 && meteor.vx > 0);
  bounce(r, 1);
  m.mutation = "Thunderstorm";
  bounce(r, 0);
  assert.equal(r.shot.flare, "Volt");
  combat.settle(r, 0, "Winner");
  assert.equal(r.result.bonus, 6);
});
test("six builds link with real equipment, track discoveries once, and reset at the next match", () => {
  const {r} = fight(), w = r.road, p = r.team[0];
  for (const [key, pocket, rubber, blade] of [
    ["Volcano", ["Fire"], "Magma", "Carbon"],
    ["Blizzard", ["Ice"], "Cryo", "Willow"],
    ["Black Hole", ["Gravity"], "Magnet"],
    ["Plague Doctor", ["Venom"], "Vampire"],
    ["Storm King", ["Thunder","Volt"], "Standard"],
    ["Trickster", ["Steam"], "Mirror"],
  ]) {
    r.pocket = pocket;
    p.FH = rubber;
    w.blade = blade || "Allround";
    assert.deepEqual(activeBuilds(r), [key]);
    linkBuilds(r);
    linkBuilds(r);
  }
  assert.equal(w.match.builds.length, 6);
  assert.equal(w.career.book.length, 6);
  p.hp = 60;
  combat.launch(r, 1, null);
  r.shot.batX = 0;
  const b = ball();
  combat.land(r,b);
  assert.ok(b.vx < 0);
  bounce(r,0);
  assert.equal(r.team[1].poison,2);
  assert.equal(r.team[1].frost,2);
  assert.equal(p.hp,64);
  bounce(r,1);
  bounce(r,0,"Smash");
  assert.equal(r.team[1].burn,2);
  assert.equal(r.techBonus,12);
  startMatch(r);
  assert.deepEqual(w.match.builds, ["Trickster"]);
  assert.equal(w.career.book.length,6);
});
test("XP on defeat, individual mastery, cosmetic toggles and alternate shots persist between runs", () => {
  const {r} = fight();
  r.team[0].hp = 1;
  r.team[0].shield = 0;
  combat.launch(r);
  combat.settle(r, 1, "Miss");
  assert.equal(r.phase, "lost");
  assert.ok(experience(r,"Kai") > 0);
  const next = combat.createRun();
  road.startRoad(next, structuredClone(r.road.career));
  toggleGear(next,"Kai","Solar");
  assert.equal(equipped(next,"Kai","Solar"),false);
  next.road.career.xp.Kai = 280;
  toggleGear(next,"Kai","Crossfire");
  assert.equal(selectedShot(next,"Kai",0).name,"Crossfire");
  assert.notEqual(selectedShot(next,"Mira",0).name,"Crossfire");
  assert.equal(experience(next,"Mira"),0);
});
test("rarity bonuses are paid once, rerolls cost 15 and cannot be repeated", () => {
  const {r} = fight();
  r.phase = "ko";
  r.coins = 14;
  combat.draft(r);
  const original = structuredClone(r);
  combat.reroll(r);
  assert.deepEqual(r,original);
  r.coins++;
  combat.reroll(r);
  assert.equal(r.coins,0);
  assert.ok(r.offers.every(o=>[0,1,2].includes(o.rarity)));
  r.coins = 20;
  combat.reroll(r);
  assert.equal(r.coins,20);
  r.team[0].hp = 40;
  r.offers[1].rarity = 2;
  combat.take(r,1);
  combat.take(r,1);
  assert.equal(r.team[0].hp,52);
  assert.equal(r.coins,25);
});
test("all bosses change at 60% and 25%, the regular opener never does", () => {
  assert.equal(bossStage(fight(0).r),0);
  for(const step of [7,15,23,31,39]) {
    const {r} = fight(step);
    for(const [fraction,stage] of [[1,1],[.6,2],[.25,3]]) {
      r.team[1].hp = fraction * r.team[1].max;
      assert.equal(bossStage(r),stage);
    }
    combat.launch(r);
    combat.land(r,ball());
    bounce(r,1);
    assert.ok(combat.elements[r.shot.flare]);
  }
});
test("optional map matches respect the route and cursed purchases cannot kill the player", () => {
  const seen = new Set();
  for (const step of [2,10,18,26]) {
    const {r} = fight(step,1);
    const event = r.road.match.event;
    const normal = fight(step).r.road.foe;
    seen.add(event);
    if(event==="underground") assert.equal(r.road.foe.prize,normal.prize*2);
    if(event==="mystery") assert.ok(combat.recipes[r.road.foe.element]);
    if(event==="gold"){
      combat.launch(r,1,null);
      combat.land(r,ball());
      bounce(r,0);
      assert.equal(r.coins,1);
    }
  }
  assert.equal(seen.size,4);
  const r = newRun();
  const shop = road.nodes(r).find(n=>n.kind==="shop");
  r.road.path = Array(3).fill("0-2-1");
  r.team[0].hp = 18;
  road.travel(r,shop.id,1);
  assert.equal(r.team[0].hp,18);
  r.team[0].hp++;
  road.travel(r,shop.id,1);
  assert.equal(r.team[0].hp,1);
  assert.equal(r.road.relics.length,1);
});

test("Survival counts both sides in a single rally and awards the extra relic only on victory", () => {
  const {r} = [2,10,18,26].map(step => fight(step,1)).find(g => g.r.road.match.event === "survival");
  combat.launch(r, 1, null);
  combat.land(r,ball());
  for (let i = 0; i < 14; i++) bounce(r,i%2);
  assert.ok(!r.road.match.survived);
  bounce(r,0);
  assert.equal(r.road.match.survived,true);
  assert.equal(r.combo,8);
  assert.equal(r.road.relics.length,0);
  r.team[1].hp = 1;
  combat.settle(r,0,"Winner");
  road.claim(r);
  assert.match(r.road.note,/Survival/);
  assert.ok(r.road.relics.length > 0);
  const count = r.road.relics.length;
  road.claim(r);
  assert.equal(r.road.relics.length,count);
});
test("pre-mastery saves resume in a fight with the same health, equipment and route", () => {
  const {r} = fight(2);
  delete r.road.match;
  delete r.combo;
  delete r.perfectStreak;
  r.team[0].hp = 56;
  const saved = structuredClone(r);
  const g = new Duel(saved,{hand:1,player:"Rex"});
  assert.equal(g.r.road.match.hero,"Rex");
  assert.deepEqual(g.r.team,r.team);
  assert.deepEqual(g.r.road.path,r.road.path);
  combat.launch(saved,1,null);
  combat.land(saved,ball());
  bounce(saved,0);
  assert.equal(g.r.combo,1);
});
