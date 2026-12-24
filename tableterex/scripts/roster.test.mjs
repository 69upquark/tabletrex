import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const asset = file => readFileSync(new URL('../public/rally/players/' + file, import.meta.url));

for (const player of ['Kai', 'Mira', 'Yuna', 'Ezra', 'Rex']) {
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
