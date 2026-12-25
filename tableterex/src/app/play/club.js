import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { ease, reactionPose } from './motion.mjs';
import { grainTexture, courtMaterials, dress, netWeave } from './materials.mjs';

const v = (...p) => new T.Vector3(...p);
let archive;
const models = new Map();
// Keep the full reference hand in Blender and the distributed rig. When a
// racket is equipped, replace just its free fingers and palm with the fitted
// grip, keeping the blended wrist ring on the animated forearm.
function equip(model) {
  const { skinIndex, skinWeight } = model.geometry.attributes;
  const handBones = model.skeleton.bones.map(b =>
    /^(Hand|Thumb|Index|Middle|Ring|Little)R/.test(b.name));
  const palm = new Uint8Array(skinIndex.count);
  for (let i = 0; i < palm.length; i++) {
    palm[i] = 1;
    for (let j = 0; j < 4; j++) {
      if (skinWeight.getComponent(i, j) && !handBones[skinIndex.getComponent(i, j)]) {
        palm[i] = 0;
        break;
      }
    }
  }
  const indices = model.geometry.index.array, body = [];
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i], b = indices[i + 1], c = indices[i + 2];
    if (!palm[a] || !palm[b] || !palm[c]) body.push(a, b, c);
  }
  model.geometry.setIndex(body);
}

const tones = { Vikram: 0xcd7841, MiraClub: 0xb66940, Kai: 0xde8e4a, Mira: 0xb66940, Ezra: 0x73432d, Yuna: 0xf8be92, Rex: 0xf09f61 };
function complexion(m, character) {
  m.color.set(tones[character] ?? tones.Kai);
  if (m.name === 'Nail') m.color.lerp(new T.Color(0xffc29b), .16);
  m.roughness = m.name === 'Nail' ? .53 : .8;
}
function fitGrip(grip, name) {
  grip.traverse(mesh => {
    if (!mesh.isMesh) return;
    const m = mesh.material;
    mesh.material = m.clone();
    mesh.material.onBeforeCompile = m.onBeforeCompile;
    mesh.material.customProgramCacheKey = m.customProgramCacheKey;
    complexion(mesh.material, name);
  });
}
export function loadPlayer(name) {
  if (!models.has(name)) {
    const url = name === 'Kai' ? '/rally/kai-v2.glb' : '/rally/players/' + name.toLowerCase() + '.glb';
    models.set(name, new GLTFLoader().loadAsync(url + '?studio=4').then(asset => {
      // The rigs share bone names, but retain the artist's object names in Blender.
      asset.scene.getObjectByName(name + '_Rig').name = 'Kai_Rig';
      asset.scene.getObjectByName(name).name = 'Kai';
      equip(asset.scene.getObjectByName('Kai'));
      return { ...asset, character: name };
    }).catch(error => {
      models.delete(name);
      throw error;
    }));
  }
  return models.get(name);
}

export async function loadClub(opponent, player, partner) {
  archive ||= new GLTFLoader().loadAsync('/rally/club.glb?v=4').catch(() => {
    archive = null;
    return null;
  });
  if (!opponent && !player) return archive;
  const [court, kai, local, second] = await Promise.all([
    archive, opponent && loadPlayer(opponent), player && loadPlayer(player), partner && loadPlayer(partner),
  ]);
  return court && { ...court, kai, local, second };
}
export function assemble(source, style, character = 'Kai', tableScale = 1, solar = false, venue) {
  if (!source) throw new Error('Court asset unavailable');
  const scene = clone(source.scene),
    tex = grainTexture(),
    palette = new Map();
  const find = (name) => scene.getObjectByName(name);
  scene.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const old = mesh.material;
    if (!palette.has(old.name)) palette.set(old.name, old.clone());
    mesh.material = palette.get(old.name);
    mesh.frustumCulled = !mesh.isSkinnedMesh;
    mesh.receiveShadow = true;
  });
  const hall = venue ? new T.Texture(venue.image) : new T.TextureLoader().load('/rally/hall.webp');
  hall.colorSpace = T.SRGBColorSpace;
  if (venue) hall.needsUpdate = true;
  const reflectBall = courtMaterials(palette, tex, tableScale, venue && { map: hall, seam: venue.seam });
  netWeave(find('Net'));
  for (const name of ['Apron', 'TableTop', 'Net']) find(name).scale.x = tableScale;
  find('Apron').castShadow = true;
  palette.get('Surface').color.set(0x065674);
  palette.get('Surface').metalness = 0;
  palette.get('Surface').roughness = .83;
  palette.get('Concrete').roughness = .61;
  palette
    .get('Jersey')
    .color.set(
      style === 'Dev' ? 0xc63e1f : style === 'Noor' ? 0x334e91 : style === 'Mira' ? 0x67428b : 0x007a77,
    );
  palette
    .get('SidePanel')
    .color.set(
      style === 'Dev' ? 0x752314 : style === 'Noor' ? 0x182c5c : style === 'Mira' ? 0x322345 : 0x004546,
    );
  // Warm bounce from the court keeps the underside of the fingers readable.
  for (const name of ['PlayerSkin', 'Nail']) {
    complexion(palette.get(name), character);
  }
  const wall = find('EndWalls');
  // The poster's rear wall becomes a mural on the two end walls of the model.
  const pos = wall.geometry.attributes.position;
  const uv = new T.BufferAttribute(new Float32Array(pos.count * 2), 2);
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(
      i,
      0.5 + (pos.getX(i) * Math.sign(-pos.getZ(i))) / 8.6,
      0.41 + (pos.getY(i) + 0.76) * 0.251,
    );
  }
  wall.geometry.setAttribute('uv', uv);
  // Keep the GLB's shared UVs stable across concurrent previews. Adjust the
  // texture transform per court so its skirting meets the 3D floor precisely.
  if (venue) {
    hall.repeat.y = (1 - venue.seam) / (3.34 * .251);
    hall.offset.y = venue.seam - .41 * hall.repeat.y;
  }
  wall.material = new T.MeshBasicMaterial({ map: hall });
  const bat = new T.Group();
  const front = find('BH'),
    back = find('FH'),
    grip = find('Grip');
  bat.add(find('Blade'), front, back, grip);
  // Keep the rubber sheets and hand independent when the near bat fades.
  const opponent = bat.clone();
  opponent.traverse(mesh => { if (mesh.isMesh) mesh.castShadow = true; });
  bat.traverse((m) => {
    if (!m.isMesh) return;
    const old = m.material;
    m.material = old.clone();
    m.material.onBeforeCompile = old.onBeforeCompile;
    m.material.customProgramCacheKey = old.customProgramCacheKey;
  });
  // All athletes have a dedicated hand rig.
  let impact;
  if (source.kai) {
    scene.remove(find('RallyRig'));
    const farGrip = opponent.getObjectByName('Grip');
    farGrip.rotation.y = Math.PI;
    fitGrip(farGrip, source.kai.character);
    const actor = clone(source.kai.scene);
    impact = dress(actor, solar);
    actor.getObjectByName('Kai_Rig').name = 'RallyRig';
    scene.add(actor);
  }
  const mixer = new T.AnimationMixer(scene);
  const action = mixer.clipAction((source.kai || source).animations[0]);
  action.play();
  return {
    scene,
    find,
    bat,
    opponent,
    kai: !!source.kai,
    character: source.kai?.character,
    reflectBall,
    impact,
    front,
    back,
    grip,
    mixer,
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(scene);
      scene.traverse((m) => {
        if (m.isSkinnedMesh) m.skeleton.dispose();
      });
      tex.dispose();
      hall.dispose();
    },
  };
}

// Align the Blender skeleton with the simulated contact point, retaining the keyed torso twist.
function aim(bone, child, goal) {
  const origin = bone.getWorldPosition(v());
  const a = child.getWorldPosition(v()).sub(origin).normalize();
  const b = goal.clone().sub(origin).normalize();
  const world = bone.parent.getWorldQuaternion(new T.Quaternion());
  const delta = new T.Quaternion().setFromUnitVectors(a, b);
  bone.quaternion.premultiply(world.clone().invert().multiply(delta).multiply(world));
  bone.updateWorldMatrix(true, true);
}
function chain(upper, lower, end, target, pole) {
  const shoulder = upper.getWorldPosition(v());
  const axis = target.clone().sub(shoulder);
  const a = lower.position.length(),
    b = end.position.length();
  const d = T.MathUtils.clamp(axis.length(), Math.abs(a - b) + 0.001, a + b - 0.0001);
  axis.normalize();
  const along = (a * a - b * b + d * d) / (2 * d);
  const bend = pole.addScaledVector(axis, -axis.dot(pole)).normalize();
  const elbow = shoulder
    .clone()
    .addScaledVector(axis, along)
    .addScaledVector(bend, Math.sqrt(Math.max(0, a * a - along * along)));
  aim(upper, lower, elbow);
  aim(lower, end, target);
}
// The four knuckles run along the handle. Solve this transform once in the
// keyed ready pose so the same grip follows the paddle in matches and replays.
function gripTransform(find, hand) {
  const local = (name) => hand.worldToLocal(find(name).getWorldPosition(v()));
  const y = local('IndexR').sub(local('LittleR')).normalize();
  const middle = local('MiddleR');
  const x = v().crossVectors(y, middle).normalize();
  const z = v().crossVectors(x, y);
  const rotation = new T.Quaternion()
    .setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z))
    .invert();
  // Opponent sees the same grip rotated half a turn around the handle.
  const wrist = v(-0.033, -0.158, -0.024);
  return { rotation, wrist };
}

// Only sample the playing range of the Blender action. Frame 1 is the reference pose.
function kaiFrame(pre, age, backhand, service) {
  // Frames 21 and 72 match. Ease back into that exact stance, with
  // breathing layered separately so recovery never jumps to another pose.
  const contact = service ? 49 : backhand ? 54 : 52;
  if (age < .57) {
    const u = T.MathUtils.clamp(age / .57, 0, 1);
    return T.MathUtils.lerp(contact, 72, u + u * u * (1 - u));
  }
  const load = service ? 40 : backhand ? 33 : 44;
  return pre < 0.7
    ? T.MathUtils.lerp(21, load, ease(pre / .7))
    : T.MathUtils.lerp(load, contact, ((pre - .7) / .3) ** 2);
}

export function athlete(club, style) {
  const { scene, find, opponent, mixer, kai } = club;
  scene.add(opponent);
  const root = find('RallyRig');
  const upper = find(kai ? 'UpperArmR' : 'UpperR'),
    fore = find(kai ? 'ForearmR' : 'ForeR'),
    hand = find('HandR'),
    head = find('Head');
  const legs = ['L', 'R'].map((side) => ['Thigh', 'Shin', 'Foot'].map((part) => find(part + side)));
  const footRest = legs.map(([, , f]) => f.getWorldQuaternion(new T.Quaternion()));
  if (kai) mixer.setTime(21 / 30);
  const grip = kai && gripTransform(find, hand);
  const wrist = kai ? grip.wrist : v(0, -0.141, 0);
  const handRotation = new T.Quaternion();
  const hips = kai && find('Hips');
  const pelvis = kai && hips.position.clone();
  const shoulder = v();
  const chest = find('Chest');
  const free = kai && find('UpperArmL');
  const elbow = kai && find('ForearmL');
  const palm = kai && find('HandL');
  // The mixer skips unchanged tracks. Undo the last procedural pose so IK
  // and additive motion never accumulate on held frames or replay seeks.
  const keyed = [head, chest, upper, fore, hand, free, elbow, ...legs.flat()]
    .filter(Boolean).map(bone => [bone, bone.quaternion.clone()]);
  const tempo = { Kai: 3.3, Mira: 3.7, Yuna: 3, Ezra: 3.5, Vikram: 2.6, Rex: 2.9 }[club.character] || 3.3;
  return (bot, age, b, t, reaction, stage = 0) => {
    const { recoil, sag, lift: cheer, side, live } = reactionPose(reaction, t);
    if (club.impact) club.impact.value = recoil;
    const surge = Math.max(0, stage - 1);
    const breath = Math.sin(t * tempo * (1 + .18 * surge));
    const stride = bot.stride || 0;
    const pre = age < .57 ? 0 : bot.prep || 0;
    const follow = ease(age / .16) * (1 - ease((age - .16) / .41));
    const backhand = bot.backhand;
    const first = bot.service ? 154 : style === 'Noor' ? 123 : backhand ? 92 : 61;
    const frame = kai
      ? kaiFrame(pre, age, backhand, bot.service)
      : age < 0.57
        ? first + 11 + (age * 19) / 0.57
        : pre ? first + 11 * pre : 1 + ((t * 30) % 60);
    for (const [bone, q] of keyed) bone.quaternion.copy(q);
    if (kai) hips.position.copy(pelvis);
    // The exported player tracks retain Blender's 1/30 s first-frame offset.
    mixer.setTime((kai ? frame : frame - 1) / 30);
    for (const [bone, q] of keyed) q.copy(bone.quaternion);
    if (kai) {
      pelvis.copy(hips.position);
      hips.position.y -= 0.046 + Math.max(0, 0.24 - bot.y) * 0.35;
      hips.position.y += (.007 + .004 * surge) * breath - .014 * surge - .019 * stride ** 2 - .082 * sag + .026 * cheer;
      hips.position.x += .012 * stride + .052 * recoil * side;
      hips.position.z -= .065 * recoil;
    }
    // Lean from the waist into a split step before setting the hitting arm.
    const parentQ = chest.parent.getWorldQuaternion(new T.Quaternion());
    const load = (kai ? .25 : .11) + .1 * Math.sin(pre * Math.PI) - .07 * follow
      + .016 * breath + .043 * surge - .41 * recoil + .34 * sag - .12 * cheer;
    chest.quaternion.premultiply(
      parentQ
        .clone()
        .invert()
        .multiply(
          new T.Quaternion().setFromEuler(new T.Euler(load, -.18 + .29 * side * recoil,
            -.073 - .09 * stride - .17 * side * recoil)),
        )
        .multiply(parentQ),
    );
    const stance = bot.stance ?? bot.x;
    if (kai) {
      const offset = T.MathUtils.clamp((bot.x - stance) * 0.68, -0.21, 0.21);
      root.position.set(stance + offset + 0.035, -0.76, bot.racket ? -1.95 : bot.z - 0.32);
    } else root.position.set(stance + 0.145, -0.084, bot.z - 0.56);
    root.updateMatrixWorld(true);
    const reach = backhand ? -1 : 1;
    const lift = style === 'Noor' ? -1 : 1;
    const arc = Math.sin(ease(pre) * Math.PI);
    const pull = live ? 0 : recoil;
    const drop = live ? 0 : sag;
    opponent.position.set(
      bot.x + reach * (0.21 * follow - 0.12 * arc) - .13 * pull,
      bot.y + lift * (0.205 * follow - 0.07 * arc) + .12 * pull - .14 * drop + .105 * cheer,
      bot.z + 0.095 * follow - 0.115 * arc - .13 * pull,
    );
    opponent.rotation.set(
      -0.08 + lift * (0.22 * follow - 0.16 * arc),
      reach * (0.19 - 0.5 * follow),
      -1.09 + 0.45 * lift * follow - .44 * drop + .29 * pull,
    );
    if (bot.racket) {
      // The near player follows the recorded bat, including its precise tilt.
      opponent.position.set(bot.x, bot.y, bot.z);
      opponent.quaternion.copy(bot.racket);
    }
    const target = wrist.clone().applyQuaternion(opponent.quaternion).add(opponent.position);
    // For low balls bend through the hips, keeping the blade at the hit point.
    // Foot IK below keeps the soles on the floor during the weight transfer.
    if (kai) {
      const delta = upper.getWorldPosition(shoulder).sub(target);
      const extra = Math.min(bot.racket ? 0.26 : 0.21,
        delta.length() - fore.position.length() - hand.position.length() + 0.045);
      if (extra > 0) {
        hips.position.addScaledVector(delta.normalize(), -extra);
        hips.updateWorldMatrix(true, true);
      }
    }
    chain(upper, fore, hand, target, v(-1, -0.94, -0.31));
    if (kai) {
      hand.quaternion
        .copy(fore.getWorldQuaternion(handRotation).invert())
        .multiply(opponent.quaternion)
        .multiply(grip.rotation);
      // Counterbalance the drive with a bent free arm. Bring the hand to
      // the chest on impact and raise it on a won point.
      const guard = free.getWorldPosition(shoulder);
      guard.x += .065 + .09 * arc - .14 * follow - .13 * recoil + .03 * stride;
      guard.y += -.135 + .012 * breath - .1 * sag + .16 * recoil + .24 * cheer;
      guard.z += .274 + .045 * arc - .095 * recoil - .065 * cheer;
      chain(free, elbow, palm, guard, v(.86, -.88, -.5));
    }
    // The wrist remains attached even during unreachable swings.
    opponent.position.add(hand.getWorldPosition(v()).sub(target));
    legs.forEach(([a, l, f], i) => {
      const s = i ? -1 : 1;
      const foot = root.position.clone().add(
        v(
          (kai ? 0.351 : 0.452) * s - 0.042 * stride,
          (kai ? 0.163 : -0.584) + 0.043 * Math.max(0, stride * s) ** 2,
          -0.06,
        ),
      );
      chain(a, l, f, foot, v(0.38 * s, 0, 1));
      f.quaternion.copy(l.getWorldQuaternion(new T.Quaternion()).invert().multiply(footRest[i]));
    });
    head.rotateY((kai ? 0.18 : 0.12) + T.MathUtils.clamp((b.x - root.position.x) * 0.48, -0.48, 0.48));
    head.rotateX((kai ? -.105 : .01) + .1 * Math.max(0, .36 - b.y)
      - .19 * recoil + .32 * sag - .075 * cheer - .012 * breath);
    head.rotateZ(-.16 * side * recoil + .05 * stride);
  };
}

// Build the second rig only when a side replay is opened. Solve in the same
// local coordinates as the far athlete, then turn the completed pose around.
export function replayPlayer(source, handedness) {
  const actor = clone(source.scene);
  const impact = dress(actor);
  const find = name => actor.getObjectByName(name);
  find('Kai_Rig').name = 'RallyRig';
  const mixer = new T.AnimationMixer(actor);
  mixer.clipAction(source.animations[0]).play();
  const pivot = new T.Group();
  pivot.name = 'ReplayGrip';
  const play = athlete({ scene: actor, find, opponent: pivot, mixer, kai: true, character: source.character, impact }, 'Kai');
  const rotation = new T.Quaternion();
  const reverse = new T.Quaternion().setFromAxisAngle(v(0, 1, 0), Math.PI);
  const localBall = v();
  const stance = { racket: rotation };
  return {
    actor,
    pose(p, bat, ball, time, reaction) {
      actor.scale.set(1, 1, 1);
      actor.quaternion.identity();
      actor.updateMatrixWorld(true);
      rotation.copy(bat.quaternion);
      if (handedness < 0) {
        rotation.y *= -1;
        rotation.z *= -1;
      }
      rotation.premultiply(reverse).multiply(reverse);
      stance.x = -handedness * bat.position.x;
      stance.y = bat.position.y;
      stance.z = -bat.position.z;
      stance.stance = stance.x * 0.78 + 0.16;
      stance.prep = p.drive || 0;
      stance.service = p.ready > 0;
      stance.backhand = p.face < 0;
      localBall.set(-handedness * ball.x, ball.y, -ball.z);
      play(stance, 1, localBall, time, reaction);
      actor.quaternion.copy(reverse);
      actor.scale.x = handedness;
    },
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(actor);
    },
  };
}

// The second opponent shares the cached model. Its animation mixer is scoped
// to its own skeleton so duplicate bone names never affect the first player.
export function doublesPartner(source, club) {
  const scene = clone(source.scene);
  const find = name => scene.getObjectByName(name);
  find('Kai_Rig').name = 'RallyRig';
  const impact = dress(scene);
  const mixer = new T.AnimationMixer(scene);
  mixer.clipAction(source.animations[0]).play();
  const opponent = club.opponent.clone();
  fitGrip(opponent.getObjectByName('Grip'), source.character);
  const play = athlete({ scene, find, opponent, mixer, kai: true, character: source.character, impact }, 'Kai');
  club.scene.add(scene);
  return {
    play,
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(scene);
    },
  };
}
