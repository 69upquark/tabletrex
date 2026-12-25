import test from "node:test";
import assert from "node:assert/strict";
import * as c from "../src/app/play/combat.mjs";
import { Duel } from "../src/app/play/combatEngine.mjs";
const ball = () => ({ x: 0, z: 1, vy: 2, vz: 5 });
function start(tag) {
  const r = c.createRun(22);
  if (tag) {
    r.pocket = [tag];
    r.loaded = 0;
  }
  c.begin(r);
  c.launch(r);
  c.land(r, ball());
  return r;
}
test("shared momentum, shatter replaces fire and caps at 90", () => {
  for (const hp of [100, 15]) {
    const r = start(),
      p = r.team[0];
    p.hp = hp;
    p.FH = "Magma";
    p.perks = ["Shatter", "Adrenaline"];
    for (let n = 1; n <= 10; n++) {
      r.team[1].frost = 1;
      c.contact(r, n % 2, "FH", n === 10 ? "Smash" : "Block", 7, 8, ball());
      c.land(r, ball());
      c.land(r, ball());
      assert.equal(c.pot(r), 15 + Math.min(3, Math.floor(n / 3)) * 5);
    }
    r.team[1].hp = 150;
    c.settle(r, 0, "Winner");
    c.settle(r, 0, "Winner");
    assert.equal(r.result.loss, hp === 100 ? 75 : 90);
    assert.equal(r.point, 1);
  }
});
test("let repeats tick-free, fault fixed, serve switches", () => {
  const r = c.createRun(42);
  r.loaded = 0;
  Object.assign(r.team[0], { burn: 2, heat: 5 });
  c.begin(r);
  c.launch(r);
  c.letServe(r);
  c.begin(r);
  assert.equal(r.team[0].hp, 95);
  assert.equal(r.id, 1);
  assert.equal(r.pocket.length, 2);
  for (let i = 0; i < 2; i++) {
    c.launch(r);
    c.settle(r, 1, "Net", true);
    assert.equal(r.result.loss, 15);
    c.begin(r);
  }
  assert.equal(c.serving(r), 1);
  assert.equal(c.charge(r), "Volt");
  assert.equal(r.pocket.length, 1);
});
test("mirror cannot recurse and shield precedes chip", () => {
  for (const face of ["Mirror", "Magnet", "Standard"]) {
    const r = start("Volt"),
      p = r.team[1];
    p.BH = face;
    p.perks = ["Static Shield"];
    p.hp = 4;
    c.contact(r, 1, "BH", "Block", 7, 6, ball());
    if (face === "Mirror") {
      assert.ok(r.shot.reflect);
      c.land(r, ball());
      r.team[0].BH = "Mirror";
      c.contact(r, 0, "BH", "Block", 7, 6, ball());
      assert.equal(r.team[0].hp, 95);
      assert.equal(r.shot.tag, null);
    } else if (face === "Magnet") {
      assert.equal(p.hp, 4);
      assert.equal(p.shield, 5);
    } else {
      c.settle(r, 0, "Winner");
      assert.equal(r.coins, 6);
      assert.equal(r.events.length, 1);
    }
  }
});
test("puddle applies once, frost expires, simultaneous lethal ticks lose", () => {
  const r = start("Venom");
  c.contact(r, 1, "FH", "Block", 5, 5, ball());
  c.settle(r, 0, "Out");
  assert.equal(r.team[1].stacks, 1);
  c.begin(r);
  assert.equal(r.team[1].hp, 61);
  const ice = start("Ice");
  c.settle(ice, 0, "Ace");
  assert.equal(ice.team[1].frost, 1);
  c.begin(ice);
  c.launch(ice);
  c.settle(ice, 1, "Net", true);
  assert.equal(ice.team[1].frost, 0);
  for (const p of ice.team) Object.assign(p, { hp: 3, poison: 1, stacks: 2 });
  c.begin(ice);
  assert.equal(ice.phase, "lost");
});
test("rewards, pocket limit, shop and fusion are single-use", () => {
  const r = start();
  r.team[1].hp = 1;
  r.team[0].hp = 48;
  c.settle(r, 0, "Winner");
  c.draft(r);
  r.pocket = ["Fire", "Ice", "Volt"];
  c.take(r, 1);
  assert.equal(r.phase, "draft");
  c.take(r, 1, null, [2]);
  assert.equal(r.pocket.length, 4);
  c.stop(r, "workshop");
  c.advance(r, "Steam");
  c.advance(r, "Steam");
  assert.equal(r.pocket.length, 3);
  assert.equal(r.floor, 1);
  assert.equal(r.team[0].hp, 48);
  c.begin(r);
  c.launch(r);
  r.team[1].hp = 1;
  c.land(r, ball());
  c.settle(r, 0, "Ace");
  c.draft(r);
  c.take(r, 2);
  c.stop(r, "shop");
  r.coins = 1;
  c.take(r, 1);
  assert.equal(r.coins, 1);
});
test("fixed step run with simulated pointer, real collisions and fight transitions", () => {
  const r = c.createRun(425);
  for (let n = 0; n < c.floors.length; n++) {
    const g = new Duel(r, { hand: 1 });
    for (let j = 0; j < 70000 && g.phase !== "done"; j++) {
      if (g.phase === "serve") g.swing();
      g.move(g.side === 1 ? g.ball.x + g.ball.vx * 0.03 : 0);
      if (g.phase === "live" && g.side > 0 && g.ball.z > 0.87)
        g.swing("Smash", g.ball.x > 0 ? -0.67 : 0.67);
      g.step();
    }
    assert.equal(r.phase, n === c.floors.length - 1 ? "won" : "ko");
    if (n < c.floors.length - 1) {
      c.draft(r);
      c.take(r, 2, r.team[0].perks[0]);
      c.stop(r, "rest");
    }
  }
});
