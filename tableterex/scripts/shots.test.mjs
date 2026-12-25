import test from "node:test";
import assert from "node:assert/strict";
import * as combat from "../src/app/play/combat.mjs";
import * as road from "../src/app/play/road.mjs";
import { Duel } from "../src/app/play/combatEngine.mjs";
import { maxCharge, moves, technique, train } from "../src/app/play/techniques.mjs";
import { impulse } from "../src/app/play/courtSound.mjs";

function start(seed = 425) {
  const r = combat.createRun(seed);
  road.startRoad(r);
  road.travel(r, road.nodes(r)[0].id);
  return r;
}
test("24 named techniques use the real solver, no element required", () => {
  const names = new Set();
  for (const { name: player } of combat.floors)
    for (const [slot, move] of moves.entries()) {
      const r = start();
      r.road.selected = slot;
      const g = new Duel(r, { hand: 1, player });
      const sounds = [];
      g.sound = (type) => sounds.push(type);
      g.flip();
      assert.equal(g.face(0), "BH");
      assert.equal(g.powerShot(), false);
      g.swing();
      let tech;
      for (let j = 0; j < 9000 && !tech; j++) {
        if (g.phase === "serve") g.swing();
        g.move(g.side === 1 ? g.ball.x + g.ball.vx * 0.03 : 0);
        if (g.side === 1 && g.powerShot()) {
          assert.equal(g.r.road.charge, maxCharge);
          g.cycle();
          assert.equal(r.road.selected, slot);
        }
        g.step();
        if (r.shot?.tech && r.shot.legal) tech = r.shot;
      }
      assert.ok(tech, player + " " + slot);
      assert.equal(tech.stroke, move.type);
      assert.equal(tech.tech.name, technique(player, slot).name);
      assert.equal(tech.face, "BH");
      assert.equal(g.manual, false);
      assert.equal(r.road.charge, 0);
      assert.equal(r.used[0], false);
      assert.equal(sounds.filter((t) => t === "power").length, 1);
      assert.ok(sounds.includes("bounce") && sounds.includes("flip") && sounds.includes("hit"));
      if (slot === 1) assert.equal(r.team[0].shield, 12);
      if (slot === 2) assert.ok(tech.wide);
      if (player === "Mira") assert.equal(r.team[1].burn, 1);
      if (player === "Yuna") assert.equal(r.team[1].frost, 2);
      if (player === "Kai") assert.equal(r.team[0].mag, 1);
      names.add(tech.tech.name);
    }
  assert.equal(names.size, 24);
});
test("no charge spent on misses, only landed returns and lost rallies recharge", () => {
  const r = start();
  r.road.charge = 1;
  combat.begin(r);
  combat.launch(r, 1, null);
  const b = { x: 0.2, z: 1, vz: 5, vy: 1 };
  combat.land(r, b);
  assert.equal(r.road.charge, 1);
  combat.contact(r, 0, "FH", "Block", 5, 5, b);
  assert.equal(r.road.charge, 1);
  combat.land(r, b);
  combat.land(r, b);
  assert.equal(r.road.charge, 2);
  combat.settle(r, 1, "Miss");
  assert.equal(r.road.charge, 3);
  const g = new Duel(structuredClone(r), { hand: 1, player: "Mira" });
  assert.equal(g.r.road.charge, 3);
  assert.ok(!g.powerShot());
  assert.ok(!Duel.practice("Ice", { hand: 1 }).powerShot());
});
test("training takes one draft, persists across stops, caps at rank three", () => {
  const r = start();
  train(r, 1);
  assert.equal(r.road.training, undefined);
  r.phase = "draft";
  train(r, 1);
  train(r, 1);
  road.afterPick(r);
  assert.equal(r.phase, "map");
  assert.equal(r.road.training[1], 1);
  assert.equal(r.road.selected, 1);
  for (let j = 0; j < 3; j++) {
    r.phase = "draft";
    train(r, 1);
  }
  assert.equal(r.road.training[1], 3);
  assert.equal(r.phase, "draft");
});
test("district finals switch to all powered serves at half HP", () => {
  const r = start();
  r.road.foe.boss = true;
  r.road.foe.cadence = 3;
  r.point = 3;
  assert.equal(combat.charge(r), null);
  r.team[1].hp = Math.floor(r.team[1].max / 2);
  assert.ok(combat.enraged(r));
  assert.equal(combat.charge(r), r.road.foe.element);
});
test("impact sounds are short, non-clipping and fade out at common device rates", () => {
  for (const kind of ["hit", "net", "power", "bounce", "flip"])
    for (const rate of [44100, 48000, 96000]) {
      const data = impulse(kind, rate);
      assert.ok(data.length <= rate * 0.14);
      assert.ok(data.every((v) => Math.abs(v) < 1));
      assert.ok(data.some((v) => Math.abs(v) > 0.01));
      assert.ok(Math.abs(data.at(-1)) < 0.002);
    }
});
