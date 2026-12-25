import test from "node:test";
import assert from "node:assert/strict";
import * as road from "../src/app/play/road.mjs";
import * as combat from "../src/app/play/combat.mjs";
import { kits } from "../src/app/play/combatKits.mjs";
import { Duel } from "../src/app/play/combatEngine.mjs";

function make(seed = 123) {
  const r = combat.createRun(seed);
  combat.selectKit(r, kits.Fire, "Fire", "Ice");
  road.startRoad(r);
  return r;
}
const next = (r) => road.nodes(r).filter((n) => road.unlocked(r, n));
const copy = (r) => JSON.parse(JSON.stringify(r));
function win(r) {
  combat.begin(r);
  r.team[1].hp = 1;
  combat.launch(r);
  combat.land(r, { x: 0.5, z: 1, vz: 4, vy: 1 });
  combat.settle(r, 0, "Ace");
  assert.equal(r.phase, "ko");
  road.claim(r);
}
function reach(r, kind) {
  const n = road.nodes(r).find((n) => n.kind === kind);
  r.road.path = Array.from({ length: n.step }, (_, i) => "0-" + i + "-1");
  return n;
}
test("reproducible districts with 100 unique destinations, no dead ends or skips", () => {
  const r = make();
  assert.deepEqual(make().road.world, r.road.world);
  assert.notDeepEqual(make(124).road.world, r.road.world);
  const initial = copy(r);
  road.travel(r, road.nodes(r).at(-1).id);
  assert.deepEqual(copy(r), initial);
  const types = new Set();
  for (let i = 0; i < 40; i++) {
    const run = make(i),
      list = run.road.world.flat();
    assert.equal(new Set(list.map((n) => n.id)).size, 100);
    assert.equal(new Set(list.map((n) => n.kind)).size, 20);
    for (const district of run.road.world) {
      for (const n of district) {
        types.add(n.kind);
        if (n.step !== 7) assert.ok(district.some((v) => road.connects(n, v) && v.kind !== "secret"));
        if (n.step) assert.ok(district.some((v) => road.connects(v, n)));
      }
    }
  }
  assert.equal(types.size, 20);
});
test("40 stops with checkpoint reloads, all champions and no duplicate payouts", () => {
  for (let seed = 0; seed < 60; seed++) {
    let r = make(seed);
    const bosses = [];
    for (let stop = 0; stop < 40; stop++) {
      r = copy(r);
      const options = next(r);
      const n = options[(seed + stop) % options.length];
      if (n.kind === "boss") bosses.push(combat.floors[n.opponent].name);
      const choice = road.battle(n) ? 0 : road.choices(r, n).findIndex((o) => !o.disabled);
      assert.ok(choice >= 0);
      road.travel(r, n.id, choice);
      if (road.battle(n)) {
        assert.equal(combat.rivalFor(r).name, combat.floors[n.opponent].name);
        win(r);
        if (n.kind === "street") {
          assert.equal(r.road.wave, 1);
          win(r);
        }
        const saved = copy(r);
        road.claim(r);
        assert.deepEqual(copy(r), saved);
        if (r.phase === "draft") {
          if (seed % 2) road.bank(r);
          else {
            combat.take(r, 2, r.team[0].perks[0]);
            road.afterPick(r);
          }
        }
      }
      if (r.phase === "shop") road.leave(r);
      if (r.phase === "workshop") road.leave(r);
      assert.equal(road.complete(r), stop + 1);
      assert.ok(r.coins >= 0 && r.team[0].hp > 0 && r.team[0].hp <= 100 && r.pocket.length <= 4);
    }
    assert.equal(r.phase, "won");
    assert.deepEqual(bosses, ["Kai", "Yuna", "Mira", "Vikram", "Rex"]);
    assert.deepEqual(r.road.career, { best: 5, legend: 1 });
  }
});
test("contracts, route restrictions, reputation, secret admission and career blades", () => {
  const r = make();
  road.chooseBlade(r, "Titan");
  assert.equal(r.road.blade, "Allround");
  r.road.career.best = 1;
  road.chooseBlade(r, "Carbon");
  assert.equal(r.road.blade, "Carbon");
  road.travel(r, reach(r, "office").id);
  assert.equal(r.road.contract, true);
  const n = next(r)[0];
  const prize = road.opponent(r, n).prize;
  road.travel(r, n.id);
  win(r);
  assert.equal(r.coins, prize + 12);
  assert.equal(r.road.contract, false);
  road.bank(r);
  assert.equal(r.road.rep[0], n.kind === "club" ? 22 : 26);
  r.road.path = Array(14).fill("1-5-1");
  const arena = road.nodes(r).find((v) => v.kind === "secret");
  assert.equal(road.unlocked(r, arena), false);
  r.road.elites = 2;
  assert.equal(road.unlocked(r, arena), true);
});
test("a fatal hit consumes Phoenix Feather once and Allround guards only the opening", () => {
  const r = make();
  r.road.relics = ["Phoenix Feather"];
  road.travel(r, next(r)[0].id);
  combat.begin(r);
  assert.equal(r.team[0].shield, 5);
  r.team[0].hp = 1;
  combat.launch(r);
  combat.settle(r, 1, "Out");
  assert.equal(r.team[0].hp, 15);
  combat.begin(r);
  assert.equal(r.team[0].shield, 0);
  combat.launch(r);
  combat.settle(r, 1, "Out");
  assert.equal(r.phase, "lost");
});
test("road fights use real fixed-step collision, checkpoint and reward flow", () => {
  const r = make(425);
  road.travel(r, next(r)[0].id);
  const g = new Duel(r, { hand: 1 });
  for (let j = 0; j < 70000 && g.phase !== "done"; j++) {
    if (g.phase === "serve") g.swing();
    g.move(g.side === 1 ? g.ball.x + g.ball.vx * 0.03 : 0);
    if (g.phase === "live" && g.side > 0 && g.ball.z > 0.87)
      g.swing("Smash", g.ball.x > 0 ? -0.67 : 0.67);
    g.step();
  }
  assert.equal(r.phase, "ko");
  road.claim(r);
  assert.equal(r.phase, "draft");
  road.bank(r);
  assert.equal(next(r).length, 3);
});
test("later days strengthen the rival, workshop fusion uses two charges once", () => {
  const r = make(1);
  const rival = road.nodes(r).find((n) => n.kind === "rival");
  const hp = road.opponent(r, rival).hp;
  road.travel(r, reach(r, "haunted").id, 1);
  assert.equal(road.opponent(r, rival).hp, hp + 5);
  road.travel(r, reach(r, "forge").id);
  assert.equal(r.phase, "workshop");
  road.leave(r, "Thunder");
  assert.equal(r.phase, "workshop");
  road.leave(r, "Steam");
  assert.deepEqual(r.pocket, ["Steam"]);
  const saved = copy(r);
  road.leave(r, "Steam");
  assert.deepEqual(copy(r), saved);
});
test("a district shop honors the 40 rep discount and the two-item cap", () => {
  const r = make(123);
  r.coins = 15;
  r.road.rep[0] = 40;
  road.travel(r, reach(r, "shop").id);
  assert.deepEqual(
    r.offers.map((o) => o.cost),
    [3, 1, 3],
  );
  combat.take(r, 1);
  for (const i of [0, 2]) combat.take(r, i, combat.rubbers[r.offers[i].name][0].split("/")[0]);
  assert.equal(r.coins, 11);
  road.leave(r);
  assert.equal(r.phase, "map");
  assert.equal(r.road.rep[0], 46);
});
