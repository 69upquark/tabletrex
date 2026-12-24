import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

const v = (...p) => new T.Vector3(...p);
let archive;
export async function loadClub() {
  archive ||= new GLTFLoader().loadAsync('/rally/club.glb').catch(() => {
    archive = null;
    return null;
  });
  return archive;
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
      rubber: 'float n=texture2D(grain,localPoint.xy*4.).r; diffuseColor.rgb*=0.27+1.12*n;',
      timber: 'float n=texture2D(grain,localPoint.xy*vec2(8.,0.35)).r; diffuseColor.rgb*=0.38+0.74*n;',
      fabric: 'float n=texture2D(grain,localPoint.xy*4.).r; diffuseColor.rgb*=0.85+0.22*n;',
      court: `float n=texture2D(grain,localPoint.xz*1.6).r;
       float shade=1.-0.3*exp(-abs(localPoint.z)*15.);
       float glow=0.22*smoothstep(-0.85,0.88,-localPoint.x-localPoint.z*.36);
       diffuseColor.rgb*=(0.35+0.51*n+glow)*shade;`,
      floor: `vec2 p=localPoint.xz;
       float n=texture2D(grain,p*.54).r+texture2D(grain,p*.043).r;
       vec2 w=fract(vec2((p.x+.48*p.y)*.8,p.y*.53));
       vec2 margin=smoothstep(vec2(.012),vec2(.096),min(w,1.-w));
       float patches=margin.x*margin.y*(1.-smoothstep(-3.9,-0.75,p.x-.28*p.y));
       diffuseColor.rgb*=vec3(.09+.188*n)+vec3(.94,.67,.39)*patches;
       diffuseColor.rgb*=.46+.54*smoothstep(-5.6,-3.0,p.y);
       diffuseColor.rgb*=.58+.42*smoothstep(.0,.74,4.25-abs(p.x));
       diffuseColor.rgb*=1.-.48*exp(-5.*pow(abs(3.9-abs(p.x)),2.));`,
    }[kind];
    shader.fragmentShader =
      'varying vec3 localPoint; uniform sampler2D grain;\n' +
      shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + code);
  };
}
export function assemble(source, style) {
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
    Jersey: 'fabric',
    Surface: 'court',
    Concrete: 'floor',
  })) {
    grain(palette.get(id), tex, kind);
  }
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
  const mixer = new T.AnimationMixer(scene);
  const action = mixer.clipAction(source.animations[0]);
  action.play();
  return {
    scene,
    find,
    bat,
    opponent,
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
export function athlete(club, style) {
  const { scene, find, opponent, mixer } = club;
  scene.add(opponent);
  const root = find('RallyRig');
  const upper = find('UpperR'),
    fore = find('ForeR'),
    hand = find('HandR'),
    head = find('Head');
  const legs = ['L', 'R'].map((side) => ['Thigh', 'Shin', 'Foot'].map((part) => find(part + side)));
  const footRest = legs.map(([, , f]) => f.getWorldQuaternion(new T.Quaternion()));
  const wrist = v(0, -0.141, 0);
  const chest = find('Chest');
  let rest = head.quaternion.clone(),
    torso = chest.quaternion.clone();
  return (bot, age, b, t) => {
    const pre = bot.prep || 0;
    const follow = age < 0.57 ? Math.sin(Math.PI * (age / 0.57) * (1.85 - (0.85 * age) / 0.57)) : 0;
    const backhand = bot.backhand;
    const first = bot.service ? 154 : style === 'Noor' ? 123 : backhand ? 92 : 61;
    const frame =
      age < 0.57 ? first + 11 + (age * 19) / 0.57 : pre ? first + 11 * pre : 1 + ((t * 30) % 60);
    head.quaternion.copy(rest);
    chest.quaternion.copy(torso);
    mixer.setTime((frame - 1) / 30);
    rest.copy(head.quaternion);
    torso.copy(chest.quaternion);
    // Lean from the waist into a split step before setting the hitting arm.
    const parentQ = chest.parent.getWorldQuaternion(new T.Quaternion());
    const load = 0.11 + 0.1 * pre - 0.07 * follow;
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
    root.position.set(stance + 0.145, -0.084, bot.z - 0.56);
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
    const target = wrist.clone().applyQuaternion(opponent.quaternion).add(opponent.position);
    chain(upper, fore, hand, target, v(-1, -0.94, -0.31));
    // The wrist remains attached even during unreachable swings.
    opponent.position.add(hand.getWorldPosition(v()).sub(target));
    const stride = bot.stride || 0;
    legs.forEach(([a, l, f], i) => {
      const s = i ? -1 : 1;
      const foot = root.position
        .clone()
        .add(v(0.452 * s - 0.042 * stride, -0.584 + 0.043 * Math.max(0, stride * s), -0.06));
      chain(a, l, f, foot, v(0.38 * s, 0, 1));
      f.quaternion.copy(l.getWorldQuaternion(new T.Quaternion()).invert().multiply(footRest[i]));
    });
    head.rotateY(0.12 + T.MathUtils.clamp((b.x - root.position.x) * 0.48, -0.48, 0.48));
    head.rotateX(0.01 + 0.1 * Math.max(0, 0.36 - b.y));
  };
}
