import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { AnimationMixer, Group, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { athlete, replayPlayer } from '../src/app/play/club.js';

async function loadSource() {
  const bytes = await readFile(new URL('../public/rally/kai-v2.glb', import.meta.url));
  return new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '',
  );
}

async function loadKai() {
  const { scene, animations } = await loadSource();
  const find = (name) => scene.getObjectByName(name);
  find('Kai_Rig').name = 'RallyRig';
  const mixer = new AnimationMixer(scene);
  mixer.clipAction(animations[0]).play();
  const opponent = new Group();
  return { scene, find, mixer, opponent, kai: true };
}

test('Kai has one skinned mesh, vertex colours and a complete finger rig', async () => {
  const { scene, find } = await loadKai();
  assert.equal(scene.getObjectsByProperty('isSkinnedMesh', true).length, 1);
  const model = find('Kai');
  assert.ok(model.material.vertexColors);
  assert.ok(model.geometry.index.count / 3 < 8000);
  assert.equal(model.skeleton.bones.length, 35);
  for (const name of ['ThumbR', 'IndexR', 'MiddleR', 'RingR', 'LittleR']) {
    assert.equal(find(name).parent, find('HandR'));
  }
});

test('Kai reaches the simulated paddle at contact across the playable range', async () => {
  const club = await loadKai();
  const play = athlete(club, 'Kai');
  for (const service of [true, false]) {
    for (const x of [-0.33, 0, 0.33]) {
      for (const y of [0.06, 0.15, 0.24, 0.45, 0.62]) {
        const bot = { x, y, z: -1.42, stance: 0, backhand: x > 0, service, prep: 0 };
        play(bot, 0, { x, y }, 1);
        assert.ok(club.opponent.position.distanceTo(new Vector3(x, y, bot.z)) < 0.002);
        for (const side of ['L', 'R']) {
          const foot = club.find('Foot' + side).getWorldPosition(new Vector3());
          assert.ok(Math.abs(foot.y + 0.597) < 0.002);
        }
      }
    }
  }
});

test('pausing and seeking a replay preserves the pose', async () => {
  const club = await loadKai();
  const play = athlete(club, 'Kai');
  const sample = (age) => {
    play({ x: -0.16, y: 0.19, z: -1.42, stance: 0, stride: 0.4 }, age, { x: 0.2, y: 0.26 }, 1);
    club.scene.updateMatrixWorld(true);
    return ['HandR', 'IndexR', 'Head', 'FootR', 'ForearmR'].map((n) =>
      club.find(n).getWorldPosition(new Vector3()));
  };
  const expected = sample(0.16);
  for (const age of [0.16, 0.52, 0.16, 0, 0.16]) {
    const actual = sample(age);
    if (age === 0.16) actual.forEach((p, i) => assert.ok(p.distanceTo(expected[i]) < 0.0001));
  }
});

test('the full replay player keeps the grip on both left- and right-handed contacts', async () => {
  const source = await loadSource();
  for (const hand of [1, -1]) {
    const player = replayPlayer(source, hand);
    const bat = new Group();
    for (const x of [-0.45, 0, 0.45]) {
      bat.position.set(x, 0.22, 1.4);
      bat.rotation.set(0, 0, 0.48 * hand);
      player.pose({ face: 1 }, bat, bat.position, 0.5);
      const grip = player.actor.getObjectByName('ReplayGrip').getWorldPosition(new Vector3());
      assert.ok(grip.distanceTo(bat.position) < 0.002);
    }
    player.dispose();
  }
});
