import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { fileURLToPath } from "node:url";
import { atlas, skins, ballIds, columns, rows, tile } from "../src/app/play/ballSkins.mjs";
import { elements } from "../src/app/play/combat.mjs";
import { Duel } from "../src/app/play/combatEngine.mjs";

test("the gallery has a distinct texture and tile for every playable power", async () => {
  const img = sharp(fileURLToPath(new URL("../public" + atlas, import.meta.url)));
  const meta = await img.metadata();
  assert.equal(meta.width,columns*tile);
  assert.equal(meta.height,rows*tile);
  assert.equal(ballIds.length,72);
  assert.deepEqual(new Set(ballIds),new Set(Object.keys(elements)));
  const prints = new Set();
  const pixels = await img.raw().toBuffer();
  for (const key of ballIds) {
    const {x,y} = skins[key];
    const sample = [];
    for (let v=32;v<tile-32;v+=16)
      for (let u=32;u<tile-32;u+=16) {
        const i = ((tile*y+v)*meta.width+tile*x+u)*meta.channels;
        sample.push(...pixels.subarray(i,i+3));
      }
    assert.ok(Math.max(...sample)-Math.min(...sample)>40);
    prints.add(sample.join(","));
  }
  assert.equal(prints.size,72);
});

test("every practice ball lands, plays a point and returns to the same loaded serve", () => {
  for (const id of ballIds) {
    const g = Duel.practice(id,{hand:1});
    g.load(0);
    assert.equal(g.r.loaded,0);
    g.swing();
    let landed = false;
    for (let k=0;k<5000 && g.phase !== "serve";k++) {
      g.move(0);
      g.step();
      if (g.r.last?.tag === id) landed = true;
    }
    assert.ok(landed,id);
    assert.equal(g.phase,"serve",id);
    assert.deepEqual(g.r.pocket,[id]);
    assert.equal(g.r.loaded,0);
    assert.equal(g.r.id,2);
    assert.equal(g.r.point,0);
    assert.equal(g.r.team[0].hp,70);
  }
});
