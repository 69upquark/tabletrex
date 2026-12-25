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

// Check the shipped buffers after Blender has split UV and normal seams.
// A malformed weight can pull a single vertex across the court during IK.
for (const name of roster) {
  test(name + ' skinned topology survives GLB export', () => {
    const bytes = asset(name === 'Kai' ? '../kai-v2.glb' : name.toLowerCase() + '.glb');
    const size = bytes.readUInt32LE(12);
    const glb = JSON.parse(bytes.toString('utf8', 20, 20 + size));
    const primitive = glb.meshes[0].primitives[0];
    const attributes = primitive.attributes;
    function values(index) {
      const a = glb.accessors[index];
      const view = glb.bufferViews[a.bufferView];
      const start = bytes.byteOffset + 28 + size + (view.byteOffset || 0) + (a.byteOffset || 0);
      const Type = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType];
      const width = { SCALAR: 1, VEC3: 3, VEC4: 4 }[a.type];
      assert.ok(!view.byteStride || view.byteStride === width * Type.BYTES_PER_ELEMENT);
      return new Type(bytes.buffer, start, a.count * width);
    }
    const pos = values(attributes.POSITION);
    const indices = values(primitive.indices);
    const weights = values(attributes.WEIGHTS_0);
    const joints = values(attributes.JOINTS_0);
    assert.equal(weights.length, pos.length / 3 * 4);
    assert.equal(weights.length, joints.length);
    const colors = glb.accessors[attributes.COLOR_0];
    assert.ok(['VEC3', 'VEC4'].includes(colors.type));
    assert.equal(colors.count, pos.length / 3);
    for (let i = 0; i < weights.length; i += 4) {
      let sum = 0;
      for (let j = i; j < i + 4; j++) {
        assert.ok(joints[j] < glb.skins[0].joints.length && weights[j] >= 0);
        sum += weights[j];
      }
      assert.ok(Math.abs(sum - 1) < 1e-5, 'unnormalized bone weights');
    }
    for (let i = 0; i < indices.length; i += 3) {
      const a = 3 * indices[i], b = 3 * indices[i + 1], c = 3 * indices[i + 2];
      const x = pos[b] - pos[a], y = pos[b + 1] - pos[a + 1], z = pos[b + 2] - pos[a + 2];
      const u = pos[c] - pos[a], v = pos[c + 1] - pos[a + 1], w = pos[c + 2] - pos[a + 2];
      const area = Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u);
      assert.ok(Number.isFinite(area) && area > 1e-11, 'invalid triangle ' + i / 3);
    }
  });
}
