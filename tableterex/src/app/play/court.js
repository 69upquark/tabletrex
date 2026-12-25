import * as T from 'three';
import { ballFinish } from './ballFinish';
import { classicBalls } from './classic.mjs';
import { reactionPose } from './motion.mjs';
import { ballMaterial } from './materials.mjs';

const v = (...args) => new T.Vector3(...args);
import { assemble, athlete, replayPlayer, doublesPartner } from './club';
import { courtSize } from './courtSize.mjs';
function part(parent, geometry, color, x = 0, y = 0, z = 0) {
  const material = color.isMaterial ? color : new T.MeshStandardMaterial({ color, roughness: 0.78 });
  const m = new T.Mesh(geometry, material);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
function box(g, c, w, h, d, ...xyz) {
  return part(g, new T.BoxGeometry(w, h, d), c, ...xyz);
}
function wallLogo(scene) {
  // The hall mural already carries the wordmark. Mount the store mascot
  // beside it, just in front of the painted surface at z = -5.485 m.
  const map = new T.TextureLoader().load('/images/tableterex-logo.webp');
  map.colorSpace = T.SRGBColorSpace;
  const paint = new T.MeshBasicMaterial({
    map, color: 0xe5d4c4, transparent: true, opacity: .88, depthWrite: false,
  });
  const width = .72;
  return part(scene, new T.PlaneGeometry(width, width * 458 / 792), paint, -2.07, .975, -5.47);
}
function oval(g, c, w, h, d, ...xyz) {
  const m = part(g, new T.SphereGeometry(1, 24, 16), c, ...xyz);
  m.scale.set(w, h, d);
  return m;
}
function limb(g, c, a, b, r, s) {
  const m = part(g, new T.CylinderGeometry(s, r, 1, 10), c);
  m.position.lerpVectors(a, b, 0.5);
  m.scale.y = a.distanceTo(b);
  m.quaternion.setFromUnitVectors(v(0, 1, 0), b.clone().sub(a).normalize());
  return m;
}
function texture(paint) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  paint(cv.getContext('2d'));
  const map = new T.CanvasTexture(cv);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
function softShadow(scene, w, d, opacity) {
  const map = texture((c) => {
    const gradient = c.createRadialGradient(128, 128, 4, 128, 128, 126);
    gradient.addColorStop(0, '#090806');
    gradient.addColorStop(1, 'transparent');
    c.fillStyle = gradient;
    c.fillRect(0, 0, 256, 256);
  });
  const m = part(
    scene,
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  return m;
}
// Fixed-size, camera-facing ribbon built from the real flight samples.
function flightEffects(scene, camera, reduced) {
  const positions = new T.BufferAttribute(new Float32Array(18 * 3), 3);
  const shade = new T.BufferAttribute(new Float32Array(18 * 4), 4);
  const geom = new T.BufferGeometry();
  const indices = [];
  for (let k = 0; k < 16; k += 2) indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  geom.setIndex(indices);
  geom.setAttribute('position', positions);
  geom.setAttribute('color', shade);
  geom.setAttribute('across', new T.Float32BufferAttribute(
    Array.from({ length: positions.count }, (_, i) => i % 2 ? 1 : -1), 1,
  ));
  const trail = part(scene, geom, new T.MeshBasicMaterial({
    transparent: true, depthWrite: false, vertexColors: true, side: T.DoubleSide,
    blending: T.AdditiveBlending, forceSinglePass: true,
  }));
  trail.material.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute float across; varying float offsetTrail;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\noffsetTrail = across;');
    shader.fragmentShader = 'varying float offsetTrail;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>',
      '#include <color_fragment>\ndiffuseColor.a *= 1. - smoothstep(.08, 1., abs(offsetTrail));',
    );
  };
  trail.frustumCulled = false;
  const gold = texture((ctx) => {
    ctx.translate(128, 128);
    ctx.strokeStyle = '#ffdf75';
    ctx.shadowBlur = 19;
    ctx.shadowColor = '#ff9800';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.arc(0, 0, 108, 0, Math.PI * 2);
    ctx.stroke();
    ctx.stroke();
    ctx.strokeStyle = '#fff8b5';
    ctx.lineWidth = 5;
    ctx.stroke();
  });
  const cross = texture((ctx) => {
    ctx.strokeStyle = '#ff6145';
    ctx.lineWidth = 38;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(55, 55); ctx.lineTo(201, 201);
    ctx.moveTo(201, 55); ctx.lineTo(55, 201);
    ctx.stroke();
  });
  const decal = (map) => {
    const plane = part(scene, new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({
      map, transparent: true, depthWrite: false, side: T.DoubleSide,
    }));
    plane.rotation.x = -Math.PI / 2;
    return plane;
  };
  const rings = [decal(gold), decal(gold)];
  const aim = decal(texture(ctx => {
    ctx.strokeStyle = '#fffaf0';
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.arc(128, 128, 76, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fffaf0';
    ctx.beginPath();
    ctx.arc(128, 128, 22, 0, Math.PI * 2);
    ctx.fill();
  }));
  aim.scale.setScalar(0.092);
  aim.rotation.x = 0;
  const burst = decal(gold), fault = decal(cross);
  // Show the final section of the recorded trajectory when a ball slips past.
  const missedPath = new T.Line(
    new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(3 * 18), 3)),
    new T.LineDashedMaterial({ color: 0xfff4df, dashSize: 0.035, gapSize: 0.022,
      transparent: true, depthWrite: false }),
  );
  missedPath.frustumCulled = false;
  scene.add(missedPath);
  let lastMiss;
  const a = v(), b = v(), tangent = v(), normal = v();
  const badge = softShadow(scene, 0.054, 0.054, 0.68);
  const color = new T.Color();
  return (state, frames, side, detail, targets) => {
    const { t, ball, impact, player } = state;
    badge.visible = player.ready > 0.93 && !detail;
    if (badge.visible) {
      badge.position.set(ball.x, 0.274, ball.z);
      badge.material.opacity = Math.max(0, 0.66 - (ball.y - 0.29) * 8);
    }
    for (let j = 0; j < 2; j++) {
      const p = targets?.[j];
      const ring = rings[j];
      ring.visible = !!p && !side;
      if (ring.visible) {
        ring.position.set(p.x, 0.003, p.z);
        ring.scale.setScalar(p.r * 256 / 108);
        ring.material.opacity = reduced ? 1 : 0.94 + 0.06 * Math.sin(t * 5);
      }
    }
    aim.visible = !side && Number.isFinite(player.aim);
    if (aim.visible) aim.position.set(player.aim, 0.053, -1.06);
    const age = impact ? t - impact.t : Infinity;
    const bad = impact && ['miss', 'out', 'net'].includes(impact.kind);
    fault.visible = !side && !!bad && age >= 0 && age < 1.3;
    burst.visible = !side && !bad && age >= 0 && age < 0.42;
    if (fault.visible) {
      const net = impact.kind === 'net';
      const onTable = impact.kind === 'miss';
      fault.position.set(impact.x, onTable ? 0.006 : Math.max(0.036, impact.y), onTable ? Math.min(1.3, impact.z) : impact.z);
      fault.rotation.x = onTable ? -Math.PI / 2 : 0;
      fault.scale.setScalar((net ? 0.093 : 0.115) * (reduced ? 1 : 1 + 0.27 * Math.exp(-age * 10)));
      fault.material.opacity = Math.min(1, (1.3 - age) * 4);
    }
    missedPath.visible = fault.visible && impact.kind === 'miss' && !reduced;
    if (missedPath.visible) {
      if (lastMiss !== impact) {
        lastMiss = impact;
        const path = missedPath.geometry.attributes.position;
        const start = Math.max(0, frames.length - path.count);
        for (let i = 0; i < path.count; i++) {
          const sample = frames[start + i]?.ball || ball;
          path.setXYZ(i, sample.x, sample.y, sample.z);
        }
        path.needsUpdate = true;
        missedPath.geometry.setDrawRange(0, Math.min(path.count, frames.length));
        missedPath.computeLineDistances();
      }
      missedPath.material.opacity = 0.88 * fault.material.opacity;
    }
    if (burst.visible) {
      burst.position.set(impact.x, 0.006, impact.z);
      const target = impact.kind === 'gold';
      burst.scale.setScalar(reduced ? 0.15 : 0.045 + (target ? 0.77 : 0.3) * Math.sqrt(age / 0.42));
      burst.material.opacity = (target ? 1 : 0.65) * (1 - age / 0.42);
    }
    trail.visible = !state.fx?.id && !state.reduced && !side && !reduced && frames.length > 0 && ball.z < 2.1;
    if (!trail.visible) return;
    color.set(classicBalls[ball.classicBall]?.color || 0xeaf8ff);
    a.set(ball.x, ball.y, ball.z);
    let count = 0;
    for (let j = frames.length - 1; j >= 0 && count < 9; j--) {
      const sample = frames[j];
      const seconds = t - sample.t;
      if (seconds > 0.14) break;
      b.set(sample.ball.x, sample.ball.y, sample.ball.z);
      if (seconds < 0 || a.distanceToSquared(b) < 0.00001) continue;
      tangent.subVectors(a, b);
      normal.subVectors(camera.position, a).cross(tangent).normalize();
      const w = Math.max(0, 1 - seconds / 0.14);
      normal.multiplyScalar(0.017 * w);
      for (let sign = -1; sign <= 1; sign += 2) {
        const index = count * 2 + (sign + 1) / 2;
        positions.setXYZ(index, a.x + sign * normal.x, a.y + sign * normal.y, a.z + sign * normal.z);
        shade.setXYZW(index, color.r, color.g, color.b, w * w * .61);
      }
      count++;
      a.copy(b);
    }
    geom.setDrawRange(0, Math.max(0, count - 1) * 6);
    positions.needsUpdate = shade.needsUpdate = true;
  };
}

export function court(canvas, options, source, preview = false) {
  const table = courtSize(options.doubles);
  const club = assemble(source, options.style, options.player, table.scale, preview === "player" && options.solar, options.venue);
  const { bat: g, front, back, grip, find } = club;

  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const camera = new T.PerspectiveCamera(38, 1, 0.01, 25);
  const scene = new T.Scene();
  scene.add(new T.HemisphereLight(0xe1efff, 0xc3a694, 1.38));
  const sun = new T.DirectionalLight(0xffe5c6, 2.85);
  sun.position.set(-3.6, 4.9, 2.55);
  scene.add(sun);
  const edge = new T.DirectionalLight(0xb4e3ff, 2.12);
  edge.position.set(2.4, 1.6, -3);
  scene.add(edge);
  // A single soft shadow pass covers both baselines. The racket inspector
  // is isolated against transparency and needs no shadow map.
  if (preview !== true) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    sun.castShadow = true;
    const span = preview === 'player' ? 1.55 : 3.1;
    if (preview === 'player') {
      sun.position.z -= 1.74;
      sun.target.position.z = -1.74;
      scene.add(sun.target);
    }
    const resolution = canvas.clientWidth < 720 ? 512 : 1024;
    sun.shadow.mapSize.set(resolution, resolution);
    Object.assign(sun.shadow.camera, {
      left: -span, right: span, bottom: -span, top: span, near: 1, far: 12,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = .008;
    sun.shadow.bias = -.00024;
    sun.shadow.radius = 2.6;
    sun.shadow.intensity = .67;
  }
  scene.add(g);
  const sleeve = find('Sleeve'),
    palm = find('Palm');
  palm.visible = false;
  function paint(face) {
    const red = (face === 1) === options.red;
    for (const [obj, colour] of [
      [front, red ? 0xbf1c20 : 0x242329],
      [back, red ? 0x242329 : 0xbf1c20],
    ]) {
      obj.traverse((m) => {
        if (m.material && (preview || m.material.name !== 'Citrus')) m.material.color.set(colour);
      });
    }
  }
  paint(1);
  let draw, replay, partner, mascot;
  if (preview === 'player') {
    const play = athlete(club, 'Kai');
    const actor = find('RallyRig').parent;
    for (const child of club.scene.children) {
      child.visible = child === actor || child === club.opponent;
    }
    g.visible = false;
    scene.add(club.scene);
    softShadow(scene, 1.63, .95, .9).position.set(0, -.76, -1.8);
    const soles = ['L', 'R'].map(side => ({
      foot: find('Foot' + side), shadow: softShadow(scene, .39, .6, .94),
    }));
    const bot = { x: -.065, stance: 0, y: .24, z: -1.42 };
    const ball = { x: 0, y: .3 };
    draw = ({ angle, t, drive, hurt }) => {
      const radius = options.showcase ? 2.06 : 3.12;
      camera.position.set(radius * Math.sin(angle), .44, radius * Math.cos(angle) - 1.74);
      camera.lookAt(0, options.showcase ? .305 : .035, -1.74);
      const age = drive - .37;
      bot.prep = age < 0 ? Math.max(0, drive / .37) : 0;
      play(bot, age < 0 ? 1 : age, ball, t,
        hurt < 1 ? { at: t - hurt, damage: 30, side: 1 } : null);
      for (const { foot, shadow } of soles) {
        foot.getWorldPosition(shadow.position);
        shadow.position.y = -.757;
        shadow.position.z += .07;
      }
      renderer.render(scene, camera);
    };
  } else if (preview) {
    grip.visible = false;
    camera.position.set(0, 0, 0.62);
    camera.lookAt(0, 0, 0);
    g.position.y = 0.051;
    draw = ({ angle, split }) => {
      front.position.z = split;
      back.position.z = -split;
      g.rotation.y = angle;
      renderer.render(scene, camera);
    };
  } else {
    scene.add(club.scene);
    const room = options.decorate?.(scene, club, edge, options.venue, softShadow);
    if (!room) mascot = wallLogo(scene);
    softShadow(scene, 3.8, 5.4, 0.64).position.y = -0.758;
    const shoes = ['L', 'R'].map((side) => ({
      foot: find('Foot' + side),
      shadow: softShadow(scene, 0.32, 0.51, 0.94),
    }));
    const feet = softShadow(scene, 1.55, 1, 0.61);
    feet.position.y = -0.756;
    const versus = options.mode === 'match' || options.mode === 'run';
    find('RallyRig').visible = versus;
    const player = versus ? athlete(club, options.style) : null;
    if (!player) {
      box(scene, 0x292b2c, 0.17, 0.26, 0.2, 0, 0.125, -1.61);
      limb(scene, 0x17191c, v(0, 0.24, -1.69), v(0, 0.24, -1.49), 0.076, 0.064);
      oval(scene, 0x080808, 0.047, 0.047, 0.012, 0, 0.24, -1.48);
    }
    if (options.doubles && source.kai) partner = doublesPartner(source.second || source.kai, club);
    const partnerFeet = partner && softShadow(scene, 1.55, 1, 0.61);
    const ball = find('Ball');
    ball.material = ballMaterial(ball.material);
    ball.receiveShadow = false;
    const combat = options.combatFX?.(scene, club, ball);
    const classicSkin = !combat && options.mode === 'match' && options.classicBall
      ? ballFinish(ball.material) : null;
    const shadow = softShadow(scene, 0.095, 0.12, 0.85);
    const nearFeet = softShadow(scene, 1.5, 0.92, 0.63);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const effects = flightEffects(scene, camera, reduced);
    sleeve.traverse((m) => {
      if (m.isMesh) {
        const original = m.material;
        m.material = original.clone();
        // Only the palm and grip have baked occlusion colours. The sleeve
        // shares their skin tone but doesn't have the vertex attribute.
        if (options.solar && original.name === 'Cuff') {
          m.material.color.set(0xffbf37);
          m.material.metalness = .35;
        }
        m.material.vertexColors = !!m.geometry.attributes.color;
        m.material.onBeforeCompile = original.onBeforeCompile;
        m.material.customProgramCacheKey = original.customProgramCacheKey;
        m.material.transparent = true;
      }
    });
    const wrist = v(0.033, -0.158, 0.024);
    const elbow = v();
    const armAxis = v(0, 0, 1);
    const armDirection = v();
    grip.scale.x = palm.scale.x = options.hand;
    wrist.x *= options.hand;
    g.traverse((m) => {
      if (m.material) m.material.transparent = true;
    });
    const dots = new T.InstancedMesh(
      new T.SphereGeometry(0.009, 8, 6),
      new T.MeshBasicMaterial({ color: 0xfff9ec }),
      38,
    );
    dots.frustumCulled = false;
    scene.add(dots);
    const dotMatrix = new T.Matrix4();
    draw = (state, side = false, frames = [], detail = false, targets = []) => {
      const { player: p, bot, ball: b, other, t } = state;
      dots.visible = side && !detail;
      if (dots.visible) {
        dots.count = 0;
        for (let i = frames.length - 1; i >= 0 && dots.count < 38; i--) {
          const f = frames[i];
          if (f.t > t || i % 3) continue;
          dots.setMatrixAt(dots.count++, dotMatrix.makeTranslation(f.ball.x, f.ball.y, f.ball.z));
        }
        dots.instanceMatrix.needsUpdate = true;
      }
      // Widen the replay lens for both baselines without crossing the side wall.
      const wideReplay = side && !detail;
      const lens = Math.max(36.5, Math.atan((wideReplay ? 0.66 : table.lens) / camera.aspect) * 115);
      if (camera.fov !== lens) {
        camera.fov = lens;
        camera.updateProjectionMatrix();
      }
      if (detail) {
        camera.position.set(p.x + 0.28, p.y + 0.06, p.z - 0.35);
        camera.lookAt(p.x, p.y, p.z);
      } else if (side) {
        camera.position.set(4.12, 0.74, 0);
        camera.lookAt(0, 0.15, 0);
      } else {
        camera.position.set(0, 0.685, 2.76);
        camera.lookAt(0, 0.051, 0);
      }
      const reactions = !state.reduced && state.reactions;
      const near = reactionPose(reactions?.[0], t);
      const stage = state.combat?.stage || 0;
      if (stage) {
        edge.color.set(stage === 3 ? 0xff652c : stage === 2 ? 0x82dfff : 0xb4e3ff);
        edge.intensity = stage === 3 ? 3.6 : stage === 2 ? 2.9 : 2.12;
      }
      player?.(bot, other, b, t || 0, reactions?.[1], stage);
      if (partner && state.partner) {
        partner.play(state.partner, state.partner.age, b, t, reactions?.[1]);
        partnerFeet.position.set(state.partner.stance, -0.756, state.partner.z - 0.55);
      }
      feet.position.set(bot.stance || 0, -0.756, bot.z - 0.55);
      for (const { foot, shadow } of shoes) {
        shadow.visible = !!player;
        if (player) {
          foot.getWorldPosition(shadow.position);
          shadow.position.y = -0.755;
          shadow.position.z += 0.065;
        }
      }
      ball.position.set(b.x, b.y, b.z);
      ball.visible = (b.z < 2.34 || side) && !state.fx?.hide;
      classicSkin?.(b.classicBall, reduced || state.reduced ? 0 : t * 3, 0, 0.8);
      combat?.(state);
      room?.(state.combat);
      const size = options.contrast || camera.aspect < 1 ? 0.027 : 0.0215;
      ball.scale.setScalar(size / 0.02);
      club.reflectBall(ball, !!state.combat?.tag);
      shadow.visible = ball.visible && Math.abs(b.z) < 1.37 && Math.abs(b.x) <= table.half;
      shadow.position.set(b.x, 0.002, b.z);
      shadow.scale.setScalar(.69 + Math.min(1, Math.max(0, b.y)) * 1.62);
      shadow.material.opacity = Math.max(.15, .93 - b.y * 1.19) * ball.material.opacity;
      effects(state, frames, side, detail, targets);
      const h = options.hand;
      const release = 1 - p.ready;
      const rest = p.rest || 0;
      const settle = rest * Math.sin(t * 2.7) * 0.006;
      const turn = p.turn ?? p.face;
      const drive = p.drive || 0;
      // Keep the right-hand diagonal serve clear of the racket on phones.
      const narrow = Math.min(1, Math.max(options.doubles ? .96 : 0, camera.aspect / 1.32));
      // Centre of the palm is the launch point. Keep the follow-through clear of the falling ball.
      palm.visible = !detail && !wideReplay && p.ready > 0;
      palm.position.set(
        (p.palmX ?? -h * 0.12) - h * 0.27 * release,
        0.271 + 0.059 * p.lift - 0.4 * release,
        1.48 + 0.17 * release,
      );
      palm.rotation.set(-0.13 * p.lift, h * 0.32 * release, h * 0.16 * p.lift);
      palm.scale.set(h, 1, 1).multiplyScalar(side ? 1 : 1.16);
      // At contact the blade normal matches the normal in the collision solver.
      g.position.set(p.x * (1 - rest * (1 - narrow)), p.y + settle, p.z);
      g.rotation.order = 'YXZ';
      g.rotation.set(
        (p.pitch * Math.PI) / 180 * (1 - rest) - rest * 0.82,
        (-p.yaw * Math.PI) / 180 * (1 - rest) - h * rest * 1.36,
        h * ((0.48 * turn + 0.16 * (1 - Math.abs(turn)) + drive * 0.33 * turn) * (1 - rest) + 0.94 * rest),
      );
      // Pronate around the handle as the thumb rolls to the opposite side.
      g.rotateY(h * (1 - turn) * Math.PI * 0.5);
      // Keep the collision face exact during play. Chip hits travel through
      // the forearm, while point-ending hits also knock the paddle back.
      if (!near.live) {
        g.position.x += h * (.063 * near.recoil + .04 * near.sag);
        g.position.y += .085 * near.recoil - .093 * near.sag + .066 * near.lift;
        g.position.z += .13 * near.recoil;
        g.rotateZ(h * (.29 * near.recoil - .38 * near.sag + .15 * near.lift));
      }
      const magnification = side ? 1 : 1 + rest * 0.53;
      g.scale.setScalar(magnification);
      sleeve.position.copy(wrist).multiplyScalar(magnification).applyQuaternion(g.quaternion).add(g.position);
      elbow.set(h * (.44 + .16 * near.recoil) + p.x * .4,
        -.16 + p.y * .23 + .16 * near.recoil - .12 * near.sag, 1.99);
      armDirection.subVectors(elbow, sleeve.position);
      // Extend toward the near shoulder in first person, crop at the elbow in a side replay.
      const length = armDirection.length();
      sleeve.quaternion.setFromUnitVectors(armAxis, armDirection.normalize());
      sleeve.scale.set(magnification, magnification, side ? Math.min(0.68, length / 0.77) : 1.07);
      // The near paddle becomes translucent as the incoming ball passes behind it.
      const fade =
        !side &&
        Math.abs(b.x - p.x) < 0.12 &&
        Math.abs(b.y - p.y) < 0.14 &&
        b.z < p.z &&
        p.z - b.z < 0.62;
      if (g.userData.fade !== fade) {
        g.userData.fade = fade;
        const fadeMaterial = (m) => {
          if (m.material) {
            m.material.depthWrite = !fade;
            m.material.opacity = fade ? 0.28 : 1;
          }
        };
        g.traverse(fadeMaterial);
        sleeve.traverse(fadeMaterial);
      }
      // Keep the side analysis unobstructed in drills without the athlete asset.
      // The fitted palm follows the bat even when the full replay body takes over.
      sleeve.visible = !wideReplay;
      if (wideReplay) {
        if ((source.local || source.kai) && !replay) {
          replay = replayPlayer(source.local || source.kai, h);
          scene.add(replay.actor);
        }
        replay?.pose(p, g, b, t, reactions?.[0]);
      }
      nearFeet.visible = wideReplay && !!replay;
      if (replay) {
        replay.actor.visible = wideReplay;
        nearFeet.position.set(g.position.x * 0.78 - h * 0.16, -0.756, 2.01);
      }
      renderer.render(scene, camera);
    };
  }
  let ratio = Math.min(devicePixelRatio, 1.5),
    budget = 0,
    samples = 0;
  function resize() {
    const w = canvas.clientWidth || 1,
      h = canvas.clientHeight || 1;
    camera.aspect = w / h;
    // Leave space under the wide Combat meters in landscape.
    if (mascot && options.combatFX) {
      const wide = camera.aspect > 1.61 || (w > h && h < 550);
      mascot.position.y = wide ? .635 : .975;
      mascot.scale.setScalar(wide ? .86 : 1);
    }
    camera.fov = preview === 'player' ? Math.max(33, Math.atan(.23 / camera.aspect) * 115) : preview
      ? Math.max(34, Math.atan(0.19 / (0.55 * camera.aspect)) * 115)
      : Math.max(36.5, Math.atan(0.59 / camera.aspect) * 115);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  return {
    draw,
    pace(seconds) {
      // Ignore tab switches and startup. Adjust resolution without changing simulation time.
      if (seconds <= 0 || seconds > 0.12) return;
      budget += seconds;
      if (++samples < 90) return;
      const average = budget / samples;
      budget = samples = 0;
      const next =
        average > 0.025
          ? Math.max(0.78, ratio - 0.16)
          : average < 0.015
            ? Math.min(devicePixelRatio, 1.5, ratio + 0.08)
            : ratio;
      if (Math.abs(next - ratio) > 0.001) {
        ratio = next;
        resize();
      }
    },
    dispose() {
      observer.disconnect();
      scene.traverse((m) => {
        if (m.isInstancedMesh) m.dispose();
        m.geometry?.dispose();
        m.material?.map?.dispose();
        m.material?.dispose();
      });
      partner?.dispose();
      replay?.dispose();
      club.dispose();
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}
