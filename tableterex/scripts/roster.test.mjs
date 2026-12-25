import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { roster } from '../src/app/play/players.mjs';

const asset = file => readFileSync(new URL('../public/rally/players/' + file, import.meta.url));

test('the shared racket has aligned rubber, sponge and a flared handle', () => {
  const bytes = asset('../club.glb');
  const glb = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
  const parts = name => glb.meshes.find(m => m.name === name).primitives;
  const bounds = (name, material) => {
    const p = parts(name).find(p => glb.materials[p.material].name === material);
    return glb.accessors[p.attributes.POSITION];
  };
  const mm = (metres, target) => assert.ok(Math.abs(1000 * metres - target) < .1);
  const blade = bounds('Blade', 'Limba');
  mm(blade.max[0] - blade.min[0], 150);
  mm(blade.max[1] - blade.min[1], 249.85);
  for (const [name, rubber] of [['FH', 'Forehand'], ['BH', 'Backhand']]) {
    const sheet = bounds(name, rubber);
    const sponge = bounds(name, 'Citrus');
    for (const layer of [sheet, sponge]) {
      mm(layer.min[0], -75);
      mm(layer.max[0], 75);
      mm(layer.min[1], -69);
      mm(layer.max[1], 80);
    }
    const inner = name === 'FH' ? 'max' : 'min';
    const outer = name === 'FH' ? 'min' : 'max';
    mm(Math.abs(sponge[inner][2]), 2.9);
    mm(sheet[inner][2] - sponge[outer][2], 0);
    mm(Math.abs(sheet[outer][2] - sponge[inner][2]), 3.76);
  }
  for (const mesh of ['Grip', 'Palm']) {
    const skin = parts(mesh).find(p => glb.materials[p.material].name === 'PlayerSkin');
    const { POSITION, COLOR_0 } = skin.attributes;
    assert.equal(glb.accessors[POSITION].count, glb.accessors[COLOR_0].count);
    assert.ok(glb.accessors[skin.indices].count / 3 < 7000);
  }
});

for (const player of roster) {
  const id = player.toLowerCase();
  test(player + ' portrait and match assets', () => {
    const portrait = asset(id + '.png');
    assert.equal(portrait.readUInt32BE(16), portrait.readUInt32BE(20));
    assert.ok(portrait.readUInt32BE(16) >= 128);
    const card = asset(id + '.webp');
    assert.equal(card.toString('ascii', 8, 12), 'WEBP');
    assert.ok(card.length < 100_000);
    if (player === 'Kai') return; // Original model and stroke tests live in kai.test.mjs.
    const bytes = asset(id + '.glb');
    assert.ok(bytes.length < 1_000_000);
    assert.equal(bytes.readUInt32LE(8), bytes.length);
    const glb = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
    assert.equal(glb.meshes.length, 1);
    assert.equal(glb.meshes[0].primitives.length, 1);
    const primitive = glb.meshes[0].primitives[0];
    assert.ok(glb.accessors[primitive.indices].count / 3 <= 8000);
    assert.equal(glb.materials.length, 1);
    assert.ok(glb.images[0].bufferView !== undefined);
    assert.equal(glb.skins[0].joints.length, 35);
    const bones = glb.skins[0].joints.map(i => glb.nodes[i].name);
    for (const name of ['Head', 'Hips', 'Hand.R', 'Hand.L', 'Chest']) {
      assert.ok(bones.includes(name), name);
      assert.ok(glb.animations[0].channels.some(c => glb.nodes[c.target.node].name === name));
    }
  });
}
