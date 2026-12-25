import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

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
    models.set(name, new GLTFLoader().loadAsync(url + '?studio=2').then(asset => {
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
  if (!opponent) return archive;
  const [court, kai, local, second] = await Promise.all([
    archive, loadPlayer(opponent), player && loadPlayer(player), partner && loadPlayer(partner),
  ]);
  return court && { ...court, kai, local, second };
}
function noise() {
  const pixels = new Uint8Array(256 * 256 * 4);
  for (let i = 0; i < pixels.length; i += 4) {
    const c = 169 + Math.random() * 86;
    pixels.set([c, c, c, 255], i);
  }
  const map = new T.DataTexture(pixels, 256, 256);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipMapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}
// Blend sheet colours back into the direct lighting so a lowered head still
// reads against the dark wall. The rim follows the windows during side replays.
function dress(actor) {
  const model = actor.getObjectByName('Kai');
  model.frustumCulled = false;
  const material = model.material = model.material.clone();
  material.roughness = 0.79;
  material.customProgramCacheKey = () => 'studio-player';
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 studioN = inverseTransformDirection(normal, viewMatrix);
      float sky = smoothstep(-.52, .82, studioN.y);
      float wrap = smoothstep(-.8, .87, dot(studioN, normalize(vec3(-.6,.55,.64))));
      float grazing = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
      float rim = grazing * grazing * smoothstep(-.15,.85, dot(studioN,normalize(vec3(.8,.65,-.46))));
      vec3 soft = diffuseColor.rgb * (.73 + .32*wrap + .17*sky);
      // Preserve dark hair, but lift the shoulders and jaw under the backlight.
      soft *= mix(vec3(1.07,.99,.95), vec3(.99,1.03,1.07),sky);
      outgoingLight = mix(outgoingLight, soft, .65)
        + vec3(1.,.70,.4) * rim * (.085 + diffuseColor.rgb*.43);
      #include <opaque_fragment>`);
  };
}

function grain(m, tex, kind) {
  m.customProgramCacheKey = () => kind;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: tex };
    shader.vertexShader =
      'varying vec3 localPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n localPoint = position;',
      );
    const code = {
      rubber: `vec2 uvGrain=localPoint.xy;
        float n=texture2D(grain,uvGrain*2.3).r;
        float fine=texture2D(grain,uvGrain*5.1).r;
        float bevel=smoothstep(.068,.078,length(uvGrain*vec2(1.,.94)));
        diffuseColor.rgb*=.98+.72*(n-.83)+.43*(fine-.83)+.13*bevel;
        diffuseColor.rgb+=vec3(.014,.008,.007)*smoothstep(-.07,.082,uvGrain.y);`,
      timber: `vec2 p=localPoint.xy;
        float n=texture2D(grain,p*vec2(5.,.18)).r;
        float fibres=sin(1760.*p.x + 2.*sin(62.*p.y) + n*4.);
        diffuseColor.rgb*=.33+.78*n+.056*fibres;`,
      knit: `float thread=texture2D(grain,localPoint.xz*vec2(2.,8.)).r;
        diffuseColor.rgb*=.22+thread;`,
      skin: `float pore=texture2D(grain,localPoint.xy*3.2).r;
        diffuseColor.rgb*=.946+.065*pore;`,
      fabric: 'float n=texture2D(grain,localPoint.xy*4.).r; diffuseColor.rgb*=0.85+0.22*n;',
      court: `float n=texture2D(grain,localPoint.xz*1.6).r;
       float shade=1.-.42*exp(-abs(localPoint.z)*11.);
       float glow=.33*smoothstep(-.85,.88,-localPoint.x-localPoint.z*.36);
       float edge=1.-smoothstep(.0,.052,.7625-abs(localPoint.x));
       float windowStrip=exp(-8.*abs(localPoint.x+.48+localPoint.z*.21));
       float reflection=windowStrip*smoothstep(.28,1.35,abs(localPoint.z));
       diffuseColor.rgb*=(.24+.66*n+glow+.12*edge)*shade;
       diffuseColor.rgb+=reflection*vec3(.026,.024,.019);`,
      oak: `vec2 p=localPoint.xz;
        float n=texture2D(grain,p*vec2(2.,.075)).r;
        diffuseColor.rgb*=.23+.88*n;`,
      leaves: `float tip=smoothstep(-.45,.72,localPoint.y);
        float mottling=texture2D(grain,localPoint.xy*.13).r;
        diffuseColor.rgb*=mix(vec3(.34,.43,.41),vec3(1.45,1.24,.85),tip)*(.4+.73*mottling);`,
      floor: `vec2 p=localPoint.xz;
       float n=texture2D(grain,p*.54).r+texture2D(grain,p*.043).r;
       vec2 w=fract(vec2((p.x+.48*p.y)*.8,p.y*.53));
       vec2 margin=smoothstep(vec2(.012),vec2(.096),min(w,1.-w));
       float patches=margin.x*margin.y*(1.-smoothstep(-3.9,-0.75,p.x-.28*p.y));
       vec2 tile=abs(fract(p*.84)-.5);
       float joint=smoothstep(.496,.5,max(tile.x,tile.y));
       diffuseColor.rgb*=vec3(.51+.53*(n-1.66)-.08*joint)+vec3(1.05,.77,.49)*patches;
       diffuseColor.rgb*=.46+.54*smoothstep(-5.6,-3.0,p.y);
       diffuseColor.rgb*=.58+.42*smoothstep(.0,.74,4.25-abs(p.x));
       diffuseColor.rgb*=1.-.48*exp(-5.*pow(abs(3.9-abs(p.x)),2.));
       vec2 corners=abs(p)-vec2(.575,1.06);
       diffuseColor.rgb*=1.-.67*exp(-8.*length(corners));
       float shaft=exp(-2.6*abs(p.x+.33*p.y+2.35));
       diffuseColor.rgb+=shaft*patches*vec3(.097,.064,.032);`,
    }[kind];
    shader.fragmentShader =
      'varying vec3 localPoint; uniform sampler2D grain;\n' +
      shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + code);
    if (kind === 'skin' || kind === 'rubber') {
      const finish = kind === 'skin'
        ? `float wrap = .5+.5*inverseTransformDirection(normal,viewMatrix).y;
           outgoingLight = mix(outgoingLight, diffuseColor.rgb*vec3(1.,.82,.71),.23)
             + diffuseColor.rgb * vec3(.14,.08,.04)*(1.-wrap);`
        : `float sheen = 1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
           outgoingLight += vec3(.16,.12,.105)*sheen*sheen*(.8+.24*n);`;
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>',
        finish + '\n#include <opaque_fragment>');
    }
  };
}
export function assemble(source, style, character = 'Kai') {
  if (!source) throw new Error('Court asset unavailable');
  const scene = clone(source.scene),
    tex = noise(),
    palette = new Map();
  const find = (name) => scene.getObjectByName(name);
  scene.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const old = mesh.material;
    if (!palette.has(old.name)) palette.set(old.name, old.clone());
    mesh.material = palette.get(old.name);
    mesh.frustumCulled = !mesh.isSkinnedMesh;
  });
  for (const [id, kind] of Object.entries({
    Forehand: 'rubber',
    Backhand: 'rubber',
    Limba: 'timber',
    Walnut: 'timber',
    Cuff: 'knit',
    PlayerSkin: 'skin',
    Nail: 'skin',
    Jersey: 'fabric',
    Surface: 'court',
    Concrete: 'floor',
    Oak: 'oak',
    Fern: 'leaves',
  })) {
    grain(palette.get(id), tex, kind);
  }
  palette.get('Surface').color.set(0x0b5069);
  palette.get('Surface').metalness = 0;
  palette.get('Surface').roughness = .83;
  palette.get('Concrete').roughness = .67;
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
  const hall = new T.TextureLoader().load('/rally/hall.webp');
  hall.colorSpace = T.SRGBColorSpace;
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
  wall.material = new T.MeshBasicMaterial({ map: hall });
  const bat = new T.Group();
  const front = find('BH'),
    back = find('FH'),
    grip = find('Grip');
  bat.add(find('Blade'), front, back, grip);
  // Keep the rubber sheets and hand independent when the near bat fades.
  const opponent = bat.clone();
  bat.traverse((m) => {
    if (!m.isMesh) return;
    const old = m.material;
    m.material = old.clone();
    m.material.onBeforeCompile = old.onBeforeCompile;
    m.material.customProgramCacheKey = old.customProgramCacheKey;
  });
  // All five Blender athletes have a dedicated hand rig.
  if (source.kai) {
    scene.remove(find('RallyRig'));
    const farGrip = opponent.getObjectByName('Grip');
    farGrip.rotation.y = Math.PI;
    fitGrip(farGrip, source.kai.character);
    const actor = clone(source.kai.scene);
    dress(actor);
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
function kaiFrame(pre, age, time, backhand, service) {
  const ready = 21 + 5 * (1 - Math.cos(time * 3.8));
  const contact = service ? 49 : backhand ? 54 : 52;
  if (age < 0.57) return T.MathUtils.lerp(contact, 72, Math.max(0, age / 0.57));
  if (!pre) return ready;
  const load = service ? 40 : backhand ? 33 : 44;
  return pre < 0.7
    ? T.MathUtils.lerp(ready, load, pre / 0.7)
    : T.MathUtils.lerp(load, contact, (pre - 0.7) / 0.3);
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
  if (kai) mixer.setTime(20 / 30);
  const grip = kai && gripTransform(find, hand);
  const wrist = kai ? grip.wrist : v(0, -0.141, 0);
  const handRotation = new T.Quaternion();
  const hips = kai && find('Hips');
  const pelvis = kai && hips.position.clone();
  const shoulder = v();
  const chest = find('Chest');
  let rest = head.quaternion.clone(),
    torso = chest.quaternion.clone();
  return (bot, age, b, t) => {
    const pre = bot.prep || 0;
    const follow = age < 0.57 ? Math.sin(Math.PI * (age / 0.57) * (1.85 - (0.85 * age) / 0.57)) : 0;
    const backhand = bot.backhand;
    const first = bot.service ? 154 : style === 'Noor' ? 123 : backhand ? 92 : 61;
    const frame = kai
      ? kaiFrame(pre, age, t, backhand, bot.service)
      : age < 0.57
        ? first + 11 + (age * 19) / 0.57
        : pre ? first + 11 * pre : 1 + ((t * 30) % 60);
    head.quaternion.copy(rest);
    chest.quaternion.copy(torso);
    if (kai) hips.position.copy(pelvis);
    mixer.setTime((frame - 1) / 30);
    if (kai) {
      pelvis.copy(hips.position);
      hips.position.y -= 0.046 + Math.max(0, 0.24 - bot.y) * 0.35;
    }
    rest.copy(head.quaternion);
    torso.copy(chest.quaternion);
    // Lean from the waist into a split step before setting the hitting arm.
    const parentQ = chest.parent.getWorldQuaternion(new T.Quaternion());
    const load = (kai ? 0.25 : 0.11) + 0.1 * pre - 0.07 * follow;
    chest.quaternion.premultiply(
      parentQ
        .clone()
        .invert()
        .multiply(
          new T.Quaternion().setFromEuler(new T.Euler(load, -0.18, -0.073 - 0.09 * (bot.stride || 0))),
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
    const arc = Math.sin(pre * Math.PI);
    opponent.position.set(
      bot.x + reach * (0.21 * follow - 0.12 * arc),
      bot.y + lift * (0.205 * follow - 0.07 * arc),
      bot.z + 0.095 * follow - 0.115 * arc,
    );
    opponent.rotation.set(
      -0.08 + lift * (0.22 * follow - 0.16 * arc),
      reach * (0.19 - 0.5 * follow),
      -1.09 + 0.45 * lift * follow,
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
      const extra = Math.min(bot.racket ? 0.26 : 0.16,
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
    }
    // The wrist remains attached even during unreachable swings.
    opponent.position.add(hand.getWorldPosition(v()).sub(target));
    const stride = bot.stride || 0;
    legs.forEach(([a, l, f], i) => {
      const s = i ? -1 : 1;
      const foot = root.position.clone().add(
        v(
          (kai ? 0.398 : 0.452) * s - 0.042 * stride,
          (kai ? 0.163 : -0.584) + 0.043 * Math.max(0, stride * s),
          -0.06,
        ),
      );
      chain(a, l, f, foot, v(0.38 * s, 0, 1));
      f.quaternion.copy(l.getWorldQuaternion(new T.Quaternion()).invert().multiply(footRest[i]));
    });
    head.rotateY((kai ? 0.18 : 0.12) + T.MathUtils.clamp((b.x - root.position.x) * 0.48, -0.48, 0.48));
    head.rotateX((kai ? -0.105 : 0.01) + 0.1 * Math.max(0, 0.36 - b.y));
  };
}

// Build the second rig only when a side replay is opened. Solve in the same
// local coordinates as the far athlete, then turn the completed pose around.
export function replayPlayer(source, handedness) {
  const actor = clone(source.scene);
  dress(actor);
  const find = name => actor.getObjectByName(name);
  find('Kai_Rig').name = 'RallyRig';
  const mixer = new T.AnimationMixer(actor);
  mixer.clipAction(source.animations[0]).play();
  const pivot = new T.Group();
  pivot.name = 'ReplayGrip';
  const play = athlete({ scene: actor, find, opponent: pivot, mixer, kai: true }, 'Kai');
  const rotation = new T.Quaternion();
  const reverse = new T.Quaternion().setFromAxisAngle(v(0, 1, 0), Math.PI);
  const localBall = v();
  const stance = { racket: rotation };
  return {
    actor,
    pose(p, bat, ball, time) {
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
      play(stance, 1, localBall, time);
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
  dress(scene);
  const mixer = new T.AnimationMixer(scene);
  mixer.clipAction(source.animations[0]).play();
  const opponent = club.opponent.clone();
  fitGrip(opponent.getObjectByName('Grip'), source.character);
  const play = athlete({ scene, find, opponent, mixer, kai: true }, 'Kai');
  club.scene.add(scene);
  return {
    play,
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(scene);
    },
  };
}
