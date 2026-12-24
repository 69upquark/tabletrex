import * as T from 'three';

const v = (...args) => new T.Vector3(...args);
import { assemble, athlete } from './club';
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
export function court(canvas, options, source, preview = false) {
  const club = assemble(source, options.style);
  const { bat: g, front, back, grip, find } = club;

  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const camera = new T.PerspectiveCamera(38, 1, 0.01, 25);
  const scene = new T.Scene();
  scene.add(new T.HemisphereLight(0xfff4e7, 0xd5b8ac, 1.65));
  const sun = new T.DirectionalLight(0xffe4c3, 2.55);
  sun.position.set(-3, 5, 1);
  scene.add(sun);
  const edge = new T.DirectionalLight(0xffecdb, 2);
  edge.position.set(2, 2, -3);
  scene.add(edge);
  scene.add(g);
  const sleeve = find('Sleeve'),
    palm = find('Palm');
  palm.visible = false;
  function paint(face) {
    const red = (face === 1) === options.red;
    for (const [obj, colour] of [
      [front, red ? 0xda241b : 0x242329],
      [back, red ? 0x242329 : 0xda241b],
    ]) {
      obj.traverse((m) => {
        if (m.material && (preview || m.material.name !== 'Citrus')) m.material.color.set(colour);
      });
    }
  }
  paint(1);
  let draw;
  if (preview) {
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
    softShadow(scene, 3.8, 5.4, 0.64).position.y = -0.758;
    const shoes = ['L', 'R'].map((side) => ({
      foot: find('Foot' + side),
      shadow: softShadow(scene, 0.32, 0.51, 0.94),
    }));
    const feet = softShadow(scene, 1.55, 1, 0.61);
    feet.position.y = -0.756;
    find('RallyRig').visible = options.mode === 'match';
    const player = options.mode === 'match' ? athlete(club, options.style) : null;
    if (!player) {
      box(scene, 0x292b2c, 0.17, 0.26, 0.2, 0, 0.125, -1.61);
      limb(scene, 0x17191c, v(0, 0.24, -1.69), v(0, 0.24, -1.49), 0.076, 0.064);
      oval(scene, 0x080808, 0.047, 0.047, 0.012, 0, 0.24, -1.48);
    }
    const ball = find('Ball');
    const shadow = softShadow(scene, 0.095, 0.12, 0.85);
    const mark = part(
      scene,
      new T.RingGeometry(0.108, 0.13, 48),
      new T.MeshBasicMaterial({ color: 0xff8d2a, side: T.DoubleSide }),
    );
    mark.rotation.x = -Math.PI / 2;
    sleeve.traverse((m) => {
      if (m.isMesh) m.material = m.material.clone();
    });
    g.add(sleeve);
    sleeve.scale.x = grip.scale.x = palm.scale.x = options.hand;
    g.traverse((m) => {
      if (m.material) m.material.transparent = true;
    });
    let face = 1;
    const dots = new T.InstancedMesh(
      new T.SphereGeometry(0.009, 8, 6),
      new T.MeshBasicMaterial({ color: 0xfff9ec }),
      38,
    );
    dots.frustumCulled = false;
    scene.add(dots);
    const dotMatrix = new T.Matrix4();
    draw = ({ player: p, bot, ball: b, other, t }, side = false, frames = [], detail = false) => {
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
      if (detail) {
        camera.position.set(p.x + 0.28, p.y + 0.06, p.z - 0.35);
        camera.lookAt(p.x, p.y, p.z);
      } else if (side) {
        camera.position.set(4.04, 0.74, -0.36);
        camera.lookAt(0, 0.15, -0.36);
      } else {
        camera.position.set(0, 0.72, 2.87);
        camera.lookAt(0, 0.09, 0);
      }
      player?.(bot, other, b, t || 0);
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
      ball.visible = b.z < 2.34 || side;
      const size = options.contrast || camera.aspect < 1 ? 0.027 : 0.0215;
      ball.scale.setScalar(size / 0.02);
      shadow.visible = Math.abs(b.z) < 1.37 && Math.abs(b.x) < 0.763;
      shadow.position.set(b.x, 0.002, b.z);
      shadow.material.opacity = 0.92 - b.y * 0.72;
      mark.visible = options.mode === 'practice' || options.mode === 'serve';
      mark.position.set(-options.placement * options.hand * 0.4, 0.003, -0.68);
      palm.visible = p.ready > 0.06;
      palm.position.set(-0.12 * options.hand, 0.269 - (1 - p.ready) * 0.38, 1.48 + (1 - p.ready) * 0.38);
      const ready = p.ready * options.hand;
      g.position.set(p.x, p.y, p.z);
      g.rotation.order = 'YXZ';
      g.rotation.set(
        (p.pitch * Math.PI) / 180,
        (-p.yaw * Math.PI) / 180 + 0.08 * options.hand + 0.43 * ready,
        0.53 * options.hand - 0.91 * ready,
      );
      if (face !== p.face) {
        face = p.face;
        paint(face);
      }
      // The near paddle becomes translucent as the incoming ball passes behind it.
      const fade =
        !side &&
        Math.abs(b.x - p.x) < 0.12 &&
        Math.abs(b.y - p.y) < 0.14 &&
        b.z < p.z &&
        p.z - b.z < 0.62;
      if (g.userData.fade !== fade) {
        g.userData.fade = fade;
        g.traverse((m) => {
          if (m.material) {
            m.material.depthWrite = !fade;
            m.material.opacity = fade ? 0.28 : 1;
          }
        });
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
    camera.fov = preview
      ? Math.max(34, Math.atan(0.19 / (0.55 * camera.aspect)) * 115)
      : Math.max(35, Math.atan(0.59 / camera.aspect) * 115);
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
      club.dispose();
      renderer.dispose();
    },
  };
}
