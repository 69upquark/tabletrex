import * as T from 'three';

const v = (...args) => new T.Vector3(...args);
const up = v(0, 1, 0);
function part(parent, geometry, color, x = 0, y = 0, z = 0) {
  const material = color.isMaterial ? color : new T.MeshStandardMaterial({ color, roughness: 0.78 });
  const m = new T.Mesh(geometry, material);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
function group(parent) {
  const g = new T.Group();
  parent.add(g);
  return g;
}
function box(g, c, w, h, d, ...xyz) {
  return part(g, new T.BoxGeometry(w, h, d), c, ...xyz);
}
function oval(g, c, w, h, d, ...xyz) {
  const m = part(g, new T.SphereGeometry(1, 24, 16), c, ...xyz);
  m.scale.set(w, h, d);
  return m;
}
function limb(g, c, a, b, r, s) {
  const m = part(g, new T.CylinderGeometry(s, r, 1, 10), c);
  stretch(m, a, b);
  return m;
}
function stretch(m, a, b) {
  m.position.lerpVectors(a, b, 0.5);
  m.scale.y = a.distanceTo(b);
  m.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
}
function texture(paint) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  paint(cv.getContext('2d'));
  const map = new T.CanvasTexture(cv);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
function surface(color, wood = false) {
  const map = texture((c) => {
    c.fillStyle = '#fff';
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 16000; i++) {
      c.fillStyle = 'rgba(30,10,0,' + Math.random() * 0.24 + ')';
      c.fillRect(
        Math.random() * 256,
        Math.random() * 256,
        wood ? 0.55 : 1,
        wood ? Math.random() * 26 : 1,
      );
    }
  });
  return new T.MeshStandardMaterial({ color, map, roughness: 0.67 });
}
function paddle(parent, red = true) {
  const g = group(parent);
  const outline = new T.Shape();
  outline.moveTo(-0.04, -0.071);
  outline.bezierCurveTo(-0.092, -0.036, -0.092, 0.083, 0, 0.083);
  outline.bezierCurveTo(0.092, 0.083, 0.092, -0.036, 0.04, -0.071);
  outline.closePath();
  const wood = surface(0xf5bc73, true);
  function layer(c, depth, z) {
    const geo = new T.ExtrudeGeometry(outline, {
      depth,
      bevelThickness: 0.0006,
      bevelSize: 0.0006,
      bevelSegments: 2,
      curveSegments: 32,
    });
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 5 + 0.5, uv.getY(i) * 5 + 0.5);
    return part(g, geo, c, 0, 0, z);
  }
  layer(wood, 0.006, -0.003);
  const front = layer(surface(red ? 0xde261b : 0x242429), 0.003, 0.004);
  const back = layer(surface(red ? 0x242429 : 0xde261b), 0.003, -0.007);
  const handle = limb(g, wood, v(0, -0.176, 0), v(0, -0.064, 0), 0.018, 0.014);
  handle.scale.z = 0.78;
  for (const d of [-1, 1]) {
    box(g, 0x254059, 0.018, 0.108, 0.003, 0, -0.121, 0.012 * d);
    box(g, 0xdca55c, 0.002, 0.108, 0.003, 0, -0.121, 0.0124 * d);
  }
  return { g, front, back };
}
const skin = 0xb76b40;
function athlete(scene, style) {
  const root = group(scene);
  const shirt = style === 'Mira' ? 0x076a68 : style === 'Dev' ? 0xb64620 : 0x2e486e;
  const hair = 0x211b1c;
  const torso = group(root);
  limb(torso, shirt, v(0, 0.055, 0), v(0, 0.54, 0.19), 0.155, 0.229).scale.z = 0.64;
  oval(torso, 0x202127, 0.19, 0.145, 0.13, 0, 0.055, 0);
  limb(torso, skin, v(0, 0.5, 0.17), v(0, 0.66, 0.26), 0.077, 0.065);
  const head = group(torso);
  head.position.set(0, 0.672, 0.27);
  oval(head, skin, 0.097, 0.128, 0.109);
  oval(head, hair, 0.106, 0.077, 0.112, 0, 0.075, -0.01);
  for (const d of [-1, 1]) {
    oval(head, skin, 0.018, 0.031, 0.017, 0.095 * d, -0.012, 0);
    oval(head, 0xf0d9be, 0.016, 0.007, 0.005, 0.04 * d, 0.001, 0.099);
    oval(head, hair, 0.008, 0.007, 0.005, 0.04 * d, 0.001, 0.103);
    box(head, hair, 0.044, 0.009, 0.01, 0.04 * d, 0.022, 0.098).rotation.z = d * 0.2;
    const foot = v(0.39 * d, -0.7, 0.05);
    const knee = v(0.31 * d, -0.267, 0.18);
    limb(root, skin, knee, foot, 0.072, 0.045);
    limb(root, 0xf1eae1, foot, v(0.36 * d, -0.55, 0.08), 0.05, 0.055);
    oval(root, 0xebdbca, 0.082, 0.056, 0.15, 0.39 * d, -0.7, 0.1);
    limb(root, 0x1e2025, v(0.1 * d, 0.075, 0), knee, 0.115, 0.083);
    limb(torso, shirt, v(0.17 * d, 0.5, 0.18), v(0.274 * d, 0.392, 0.23), 0.095, 0.078);
    limb(torso, 0xf1d5aa, v(0.074 * d, 0.556, 0.185), v(0.26 * d, 0.493, 0.212), 0.015, 0.018);
  }
  oval(head, skin, 0.018, 0.03, 0.026, 0, -0.024, 0.101);
  oval(head, hair, 0.027, 0.004, 0.004, 0, -0.063, 0.092);
  for (let i = 0; i < 6; i++)
    oval(head, hair, 0.037, 0.044, 0.057, 0.027 * i - 0.068, 0.104, 0.054).rotation.z = -0.7;
  if (style === 'Mira') oval(head, hair, 0.074, 0.09, 0.077, 0, 0.088, -0.102);
  limb(torso, skin, v(0.27, 0.4, 0.21), v(0.37, 0.26, 0.28), 0.073, 0.055);
  limb(torso, skin, v(0.37, 0.26, 0.28), v(0.31, 0.32, 0.5), 0.054, 0.034);
  oval(torso, skin, 0.045, 0.046, 0.065, 0.31, 0.32, 0.5);
  const upper = limb(torso, skin, up, v(), 0.074, 0.052);
  const fore = limb(torso, skin, up, v(), 0.055, 0.035);
  const hand = oval(torso, skin, 0.049, 0.055, 0.048);
  const racket = paddle(scene, false).g;
  return (bot, t) => {
    const follow = t < 0.32 ? Math.sin((t * Math.PI) / 0.32) : 0;
    root.position.set(bot.x * 0.82 + 0.13, 0, bot.z - 0.49);
    torso.rotation.z = follow * 0.14;
    head.rotation.y = -bot.x * 0.35;
    racket.position.set(bot.x, bot.y + 0.09 * follow, bot.z + 0.08 * follow);
    racket.rotation.set(-0.12 + follow * 0.3, 0.24, -0.85 + follow * 0.6);
    const wrist = v(0, -0.114, 0)
      .applyQuaternion(racket.quaternion)
      .add(racket.position)
      .sub(root.position)
      .applyAxisAngle(v(0, 0, 1), -torso.rotation.z);
    const elbow = v(-0.389, 0.204 + follow * 0.065, 0.27);
    stretch(upper, v(-0.267, 0.4, 0.22), elbow);
    stretch(fore, elbow, wrist);
    hand.position.copy(wrist);
  };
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
function table(scene) {
  const top = group(scene);
  box(top, 0x17191c, 1.525, 0.063, 2.74, 0, -0.042, 0);
  box(top, 0x175d71, 1.525, 0.011, 2.74, 0, -0.006, 0);
  const line = 0xf9f3e6;
  for (const d of [-1, 1]) {
    box(top, line, 0.014, 0.001, 2.74, 0.755 * d, 0, 0);
    box(top, line, 1.525, 0.001, 0.014, 0, 0, 1.363 * d);
    box(top, 0x171717, 0.023, 0.198, 0.024, 0.908 * d, 0.056, 0);
    for (const s of [-1, 1]) box(top, 0x171719, 0.05, 0.69, 0.05, 0.59 * d, -0.415, 1.08 * s);
    box(top, 0x171719, 1.18, 0.035, 0.04, 0, -0.36, 1.08 * d);
  }
  box(top, line, 0.004, 0.001, 2.74);
  box(top, line, 1.81, 0.007, 0.007, 0, 0.15, 0);
  const map = texture((c) => {
    c.fillStyle = '#11151a';
    for (let i = 0; i < 256; i += 16) {
      c.fillRect(i, 0, 4, 256);
      c.fillRect(0, i, 256, 4);
    }
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(8, 0.68);
  part(
    top,
    new T.PlaneGeometry(1.81, 0.149),
    new T.MeshBasicMaterial({ map, transparent: true, side: T.DoubleSide, depthWrite: false }),
    0,
    0.076,
    0,
  );
  softShadow(top, 3.6, 5, 0.62).position.y = -0.759;
  return top;
}

export function court(canvas, options, preview = false) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const camera = new T.PerspectiveCamera(38, 1, 0.01, 20);
  const scene = new T.Scene();
  scene.add(new T.HemisphereLight(0xfff4e7, 0xd5b8ac, 1.65));
  const sun = new T.DirectionalLight(0xffe4c3, 2.55);
  sun.position.set(-3, 5, 1);
  scene.add(sun);
  const edge = new T.DirectionalLight(0xffecdb, 2);
  edge.position.set(2, 2, -3);
  scene.add(edge);
  const { g, front, back } = paddle(scene, options.red);
  let draw;
  if (preview) {
    camera.position.set(0, 0, 0.55);
    camera.lookAt(0, 0, 0);
    g.position.y = 0.051;
    draw = ({ angle, split }) => {
      front.position.z = 0.004 + split;
      back.position.z = -0.007 - split;
      g.rotation.y = angle;
      renderer.render(scene, camera);
    };
  } else {
    table(scene);
    const player = options.mode === 'match' ? athlete(scene, options.style) : null;
    if (!player) {
      box(scene, 0x292b2c, 0.17, 0.26, 0.2, 0, 0.125, -1.61);
      limb(scene, 0x17191c, v(0, 0.24, -1.69), v(0, 0.24, -1.49), 0.076, 0.064);
      oval(scene, 0x080808, 0.047, 0.047, 0.012, 0, 0.24, -1.48);
    }
    const ball = oval(scene, 0xfffaf1, 0.02, 0.02, 0.02);
    const shadow = softShadow(scene, 0.095, 0.12, 0.85);
    const mark = part(
      scene,
      new T.RingGeometry(0.108, 0.13, 48),
      new T.MeshBasicMaterial({ color: 0xff8d2a, side: T.DoubleSide }),
    );
    mark.rotation.x = -Math.PI / 2;
    const arm = group(g);
    oval(arm, skin, 0.035, 0.048, 0.035, 0.016 * options.hand, -0.119, 0);
    for (let i = 0; i < 4; i++) oval(arm, skin, 0.024, 0.009, 0.013, 0, -0.095 - 0.017 * i, 0.017);
    limb(arm, skin, v(0.022 * options.hand, -0.14, 0), v(0.17 * options.hand, -0.71, 0.76), 0.036, 0.09);
    const dots = Array.from({ length: 38 }, () => oval(scene, 0xfff9ec, 0.009, 0.009, 0.009));
    draw = ({ player: p, bot, ball: b, other, t }, side = false, frames = [], detail = false) => {
      const trail = frames.filter(frame => frame.t <= t).slice(-114);
      dots.forEach((dot, i) => {
        const f = trail[i * 3];
        dot.visible = !!f && !detail;
        if (dot.visible) dot.position.copy(f.ball);
      });
      if (detail) {
        camera.position.set(p.x + 0.28, p.y + 0.06, p.z - 0.35);
        camera.lookAt(p.x, p.y, p.z);
      } else if (side) {
        camera.position.set(3.18, 0.63, 0);
        camera.lookAt(0, 0.12, 0);
      } else {
        camera.position.set(0, 0.76, 2.87);
        camera.lookAt(0, 0.17, 0);
      }
      player?.(bot, other);
      ball.position.set(b.x, b.y, b.z);
      const size = options.contrast || camera.aspect < 1 ? 0.027 : 0.0215;
      ball.scale.setScalar(size);
      shadow.visible = Math.abs(b.z) < 1.37 && Math.abs(b.x) < 0.763;
      shadow.position.set(b.x, 0.002, b.z);
      shadow.material.opacity = 0.92 - b.y * 0.72;
      mark.visible = options.mode === 'practice' || options.mode === 'serve';
      mark.position.set(-options.placement * options.hand * 0.4, 0.003, -0.68);
      g.position.set(p.x, p.y, p.z);
      g.rotation.order = 'YXZ';
      g.rotation.set(
        (p.pitch * Math.PI) / 180,
        (-p.yaw * Math.PI) / 180 + 0.22 * options.hand,
        0.53 * options.hand,
      );
      front.material.color.set((p.face === 1) !== options.red ? 0xde261b : 0x242429);
      back.material.color.set((p.face === 1) === options.red ? 0xde261b : 0x242429);
      // The near paddle becomes translucent as the incoming ball passes behind it.
      const fade = !side && Math.abs(b.x - p.x) < 0.12 && Math.abs(b.y - p.y) < 0.14 && b.z < p.z && p.z - b.z < 0.62;
      if (g.userData.fade !== fade) {
        g.userData.fade = fade;
        g.traverse((m) => {
          if (m.material) {
            m.material.transparent = fade;
            m.material.opacity = fade ? 0.28 : 1;
            m.material.needsUpdate = true;
          }
        });
      }
      renderer.render(scene, camera);
    };
  }
  function resize() {
    const w = canvas.clientWidth || 1,
      h = canvas.clientHeight || 1;
    camera.aspect = w / h;
    camera.fov = preview
      ? Math.max(34, Math.atan(0.19 / (0.55 * camera.aspect)) * 115)
      : Math.max(38, Math.atan(0.59 / camera.aspect) * 115);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.setSize(w, h, false);
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  return {
    draw,
    dispose() {
      observer.disconnect();
      scene.traverse((m) => {
        m.geometry?.dispose();
        m.material?.map?.dispose();
        m.material?.dispose();
      });
      renderer.dispose();
    },
  };
}
