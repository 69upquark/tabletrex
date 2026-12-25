import test from "node:test";
import assert from "node:assert/strict";
import * as combat from "../src/app/play/combat.mjs";
import * as road from "../src/app/play/road.mjs";
import { Duel } from "../src/app/play/combatEngine.mjs";
import { maxCharge, moves, technique, train, dealShot, initShots, equipMove } from "../src/app/play/techniques.mjs";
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
      const drawn = r.road.dealt === slot;
      const next = r.road.deck[0];
      equipMove(r, slot);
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
      assert.equal(tech.drawn, drawn);
      assert.equal(r.road.charge, Number(drawn) + (tech.tech.name === "Static Drop" ? 2 : 0));
      assert.equal(r.road.selected, next);
      assert.equal(r.road.dealt, next);
      assert.equal(r.used[0], false);
      assert.equal(sounds.filter((t) => t === "power").length, 1);
      assert.ok(sounds.includes("bounce") && sounds.includes("flip") && sounds.includes("hit"));
      if (slot === 1) assert.ok(r.team[0].shield >= 8);
      if (slot === 2) assert.ok(tech.wide);
      assert.ok(tech.tech.text && tech.tech.stat);
      assert.doesNotThrow(() => structuredClone(r));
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
  assert.equal(r.road.selected, r.road.dealt);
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

test("saved auto draws cover the kit before refilling and never consume AI or reward rolls", () => {
  const starters = new Set();
  for (let seed = 1; seed <= 32; seed++) {
    const r = start(seed);
    const { ai, draft } = r;
    starters.add(r.road.dealt);
    const copy = JSON.parse(JSON.stringify(r));
    let previous;
    for (let pass = 0; pass < 4; pass++) {
      const draws = new Set();
      for (let i = 0; i < 4; i++) {
        initShots(copy);
        const current = r.road.dealt;
        assert.equal(current, copy.road.dealt);
        assert.equal(current, r.road.selected);
        assert.notEqual(current, previous);
        draws.add(current);
        previous = current;
        equipMove(copy, (current + 1) % 4);
        dealShot(copy);
        dealShot(r);
      }
      assert.equal(draws.size, 4);
    }
    assert.deepEqual([r.ai, r.draft], [ai, draft]);
  }
  assert.equal(starters.size, 4);
  const legacy = { seed: 42, road: { selected: 2, training: [0, 0, 3, 0] } };
  initShots(legacy);
  assert.equal(legacy.road.selected, 2);
  assert.equal(legacy.road.training[2], 3);
  assert.equal(legacy.road.deck.length, 3);
});

function landed(player, slot, setup = () => {}) {
  const r = start();
  combat.begin(r);
  combat.launch(r, 1, null);
  const b = { x: .55, z: -.8, vx: 1, vy: 2, vz: -5 };
  combat.land(r, b);
  const tech = technique(player, slot);
  combat.contact(r, 0, "FH", tech.type, 5, tech.pace, b);
  r.shot.tech = tech;
  r.road.charge = 0;
  const [p, d] = r.team;
  p.hp = 60;
  p.shield = 0;
  setup(p, d, r);
  combat.land(r, b);
  combat.land(r, b); // no duplicate activations
  return { r, b, p, d };
}

test("Kai pierces, banks Magnet, chains returns and drains charge", () => {
  const rail = landed("Kai", 0, (p,d) => { p.mag = 2; d.shield = 30; });
  combat.settle(rail.r, 0, "Winner");
  assert.equal(rail.r.result.blocked, 0);
  assert.equal(rail.r.result.bonus, 16);
  const flux = landed("Kai", 1);
  assert.deepEqual([flux.p.mag, flux.p.shield], [2, 10]);
  const arc = landed("Kai", 2);
  combat.contact(arc.r, 1, "BH", "Drive", 5, 5, arc.b);
  combat.land(arc.r, arc.b);
  combat.settle(arc.r, 0, "Out");
  assert.equal(arc.r.result.bonus, 10);
  const drop = landed("Kai", 3, (_,d) => d.mag = 3);
  assert.deepEqual([drop.d.mag, drop.r.road.charge], [0, 2]);
});

test("Mira can kindle, detonate, retaliate and consume fire", () => {
  const burning = (_,d) => { d.heat = 6; d.burn = 2; };
  const sun = landed("Mira", 0);
  assert.deepEqual([sun.d.burn, sun.d.heat], [2, 6]);
  assert.equal(landed("Mira", 0, burning).r.techBonus, 16);
  const wall = landed("Mira", 1);
  combat.settle(wall.r, 1, "Miss");
  assert.equal(wall.r.result.blocked, 10);
  const before = wall.d.hp;
  combat.begin(wall.r);
  assert.equal(wall.d.hp, before - 8);
  assert.equal(wall.r.emberWall, false);
  const flare = landed("Mira", 2);
  assert.deepEqual([flare.d.burn, flare.d.heat], [2, 8]);
  const drop = landed("Mira", 3, burning);
  assert.deepEqual([drop.p.hp, drop.d.burn], [72, 1]);
});

test("Yuna freezes, shatters, converts debuffs and seals the next rubber", () => {
  assert.equal(landed("Yuna", 0).d.frost, 2);
  const lance = landed("Yuna", 0, (_,d) => d.frost = 1);
  assert.deepEqual([lance.d.frost, lance.r.techBonus], [0, 22]);
  const shell = landed("Yuna", 1, p => p.frost = p.burn = 1);
  assert.deepEqual([shell.p.frost, shell.p.burn, shell.p.shield], [0, 0, 22]);
  const spiral = landed("Yuna", 2);
  assert.equal(spiral.d.frost, 3);
  assert.ok(spiral.b.vx < 0);
  const cut = landed("Yuna", 3, (_,d) => d.FH = "Magma");
  assert.equal(combat.reachFor(cut.r, 1, "Magnet", .1), .1);
  combat.contact(cut.r, 1, "FH", "Smash", 6, 9, cut.b);
  assert.equal(cut.r.shot.tag, null);
  assert.equal(cut.r.shot.rubber, "Standard");
});

test("Ezra has a direct finisher, wind shield, sideline kick and crosscut", () => {
  const jet = landed("Ezra", 0);
  combat.settle(jet.r, 0, "Winner");
  assert.equal(jet.r.result.bonus, 18);
  assert.ok(jet.b.vz < -6);
  const wall = landed("Ezra", 1);
  assert.equal(wall.p.shield, 8);
  assert.equal(combat.reachFor(wall.r, 0, "Standard", .1), .14);
  const loop = landed("Ezra", 2);
  assert.ok(loop.b.vx > 2 && loop.r.techBonus === 12);
  const drift = landed("Ezra", 3);
  assert.ok(drift.r.tailwind && drift.b.vx < 0);
});

test("Vikram breaks armor, regrows, poisons wide and cleanses", () => {
  const root = landed("Vikram", 0, (_,d) => d.shield = 7);
  assert.deepEqual([root.d.shield, root.r.techBonus], [0, 16]);
  const { r, p, b } = landed("Vikram", 1);
  assert.equal(p.shield, 14);
  for (const side of [1, 0]) {
    combat.contact(r, side, "BH", "Drive", 5, 5, b);
    combat.land(r, b);
  }
  assert.equal(p.hp, 63);
  const vine = landed("Vikram", 2);
  assert.deepEqual([vine.d.stacks, vine.d.poison], [2, 2]);
  const lotus = landed("Vikram", 3, p => p.frost = p.burn = p.poison = 2);
  assert.deepEqual([lotus.p.frost, lotus.p.burn, lotus.p.poison, lotus.p.hp], [0, 0, 0, 76]);
});

test("Rex executes, steals armor, builds momentum and traps", () => {
  assert.equal(landed("Rex", 0, (_,d) => d.hp = 5).r.techBonus, 20);
  const fossil = landed("Rex", 1, (_,d) => d.shield = 8);
  assert.deepEqual([fossil.d.shield, fossil.p.shield, fossil.b.vx], [0, 18, 0]);
  const orbit = landed("Rex", 2, (_,d,r) => r.returns = 6);
  assert.ok(orbit.b.vx < 0 && orbit.b.vy > 2 && orbit.r.techBonus === 21);
  const sink = landed("Rex", 3);
  assert.ok(combat.reachFor(sink.r, 1, "Standard", .1) < .071);
  assert.ok(sink.b.vy < 1.1 && sink.b.vz > -4);
});
