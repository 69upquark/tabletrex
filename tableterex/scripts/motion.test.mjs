import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { AnimationMixer, Group, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { athlete } from '../src/app/play/club.js';
import { roster } from '../src/app/play/players.mjs';
import { heroes, startRun } from '../src/app/play/rogue.mjs';
import { createRun, floors } from '../src/app/play/combat.mjs';
import { Duel } from '../src/app/play/combatEngine.mjs';
import { reactionPose } from '../src/app/play/motion.mjs';

test('each Rogue route faces the other five athletes and Combat includes all six', () => {
  assert.equal(roster.length, 6);
  assert.deepEqual(Object.keys(heroes), roster);
  assert.deepEqual(new Set(floors.map(f => f.name)), new Set(roster));
  for (const name of roster) {
    const run = startRun(name, 23);
    assert.deepEqual(new Set(run.route), new Set(roster.filter(other => other !== name)));
  }
});

test('only HP loss causes recoil, and lethal opening damage plays before the result', () => {
  const run = createRun(10);
  const g = new Duel(run, { hand: 1 });
  run.events.push({ i: 1, loss: 0, blocked: 5 });
  g.react(0);
  assert.equal(g.snapshot().reactions[1], undefined);
  Object.assign(run.team[1], { hp: 3, burn: 1, heat: 5 });
  run.phase = 'settled';
  g.prepare();
  const reaction = g.snapshot().reactions[1];
  assert.equal(g.phase, 'break');
  assert.equal(reaction.damage, 3);
  assert.ok(reaction.ko);
  assert.ok(reactionPose(reaction, g.time + .75).sag > 1);
  for (let i = 0; i < 400; i++) g.step();
  assert.equal(g.phase, 'done');
});

async function rig(name) {
  const path = name === 'Kai' ? 'kai-v2' : 'players/' + name.toLowerCase();
  const bytes = await readFile(new URL('../public/rally/' + path + '.glb', import.meta.url));
  const loader = new GLTFLoader();
  // Use the shipped skeleton, mesh and animation without a DOM image decoder.
  loader.register(parser => ({
    name: 'RigOnly',
    beforeRoot() {
      for (const m of parser.json.materials) {
        delete m.emissiveTexture;
        delete m.pbrMetallicRoughness.baseColorTexture;
      }
    },
  }));
  const { scene, animations } = await loader.parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  const find = n => scene.getObjectByName(n);
  find(name + '_Rig').name = 'RallyRig';
  const mixer = new AnimationMixer(scene);
  mixer.clipAction(animations[0]).play();
  return { scene, find, mixer, opponent: new Group(), kai: true, character: name };
}

for (const name of roster) {
  test(name + ' reaches contacts, flinches, recovers and holds the same pose on seek', async () => {
    const club = await rig(name);
    const play = athlete(club, 'Kai');
    const bot = { stance: 0, x: 0, y: .24, z: -1.42 };
    const ball = { x: .13, y: .26 };
    for (const x of [-.33, 0, .33]) {
      for (const y of [.06, .24, .62]) {
        play({ ...bot, x, y, backhand: x > 0 }, 0, ball, 1);
        const gap = club.opponent.position.distanceTo(new Vector3(x, y, bot.z));
        assert.ok(gap < .002, name + ' gap ' + gap + ' at ' + x + ', ' + y);
      }
    }
    const sample = event => {
      play(bot, 1, ball, 2, event);
      return ['Head', 'HandL', 'HandR', 'FootL', 'FootR'].map(n =>
        club.find(n).getWorldPosition(new Vector3()));
    };
    const normal = sample();
    const hit = { at: 1.9, damage: 30, side: 1 };
    const impact = sample(hit);
    assert.ok(impact[0].distanceTo(normal[0]) > .08);
    for (const foot of impact.slice(3)) assert.ok(Math.abs(foot.y + .597) < .002);
    const recovered = sample({ ...hit, at: 1 });
    recovered.forEach((p, i) => assert.ok(p.distanceTo(normal[i]) < .0001));
    sample(hit).forEach((p, i) => assert.ok(p.distanceTo(impact[i]) < .0001));
    play(bot, .56999, ball, 2);
    assert.ok(club.find('Head').getWorldPosition(new Vector3()).distanceTo(normal[0]) < .001);
  });
}
