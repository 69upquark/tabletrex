import * as T from 'three';
import { balls } from './rogue.mjs';

// One additive particle pass for all three paths, embers and table impacts.
// World-space radii keep the far-end power readable at different pixel ratios.
const palette = {
  fire: [1, 0.205, 0.018],
  ember: [1, 0.52, 0.038],
  gold: [1, 0.79, 0.018],
  ice: [0.12, 0.85, 1],
  mist: [0.71, 0.24, 1],
  pearl: [0.78, 0.64, 1],
};
function tint(id, landed, fake = false) {
  if (fake) return id === 'HT' ? palette.fire : id === 'GT' ? palette.mist : palette.ice;
  if (id.includes('G') && (!landed || (!id.includes('B') && !id.includes('H'))))
    return palette.mist;
  if (id === 'HB') return landed ? palette.fire : palette.ember;
  if (id.includes('B')) return palette.gold;
  return id.includes('H') ? palette.fire : palette.ice;
}
const count = 1800;
export function powerFX(scene, camera, renderer) {
  const group = new T.Group();
  scene.add(group);
  const geometry = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const pigment = new T.BufferAttribute(new Float32Array(count * 4), 4);
  const radius = new T.BufferAttribute(new Float32Array(count), 1);
  geometry.setAttribute('position', pos);
  geometry.setAttribute('pigment', pigment);
  geometry.setAttribute('radius', radius);
  for (const a of [pos, pigment, radius]) a.setUsage(T.DynamicDrawUsage);
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { projection: { value: 1 } },
    vertexShader: `
      attribute vec4 pigment;
      attribute float radius;
      uniform float projection;
      varying vec4 shade;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(radius*projection/max(.01,-p.z),1.5,128.);
        shade=pigment;
      }`,
    fragmentShader: `
      varying vec4 shade;
      void main(){
        vec2 uv=gl_PointCoord*2.-1.;
        float rr=dot(uv,uv);
        float core=1.-smoothstep(.015,.14,rr);
        float halo=exp(-3.8*rr)*(1.-smoothstep(.5,1.,rr));
        float alpha=.4*core+.6*halo;
        vec3 color=mix(shade.rgb,vec3(1.),.45*core*core);
        gl_FragColor=vec4(color,shade.a*alpha);
      }`,
  });
  const sparks = new T.Points(geometry, material);
  sparks.frustumCulled = false;
  group.add(sparks);
  const echoes = [-1, 1].map(() => {
    const orb = new T.Mesh(
      new T.SphereGeometry(0.024, 16, 12),
      new T.MeshPhongMaterial({
        transparent: true,
        depthWrite: false,
        shininess: 50,
      }),
    );
    group.add(orb);
    return orb;
  });
  const prefersQuiet = window.matchMedia('(prefers-reduced-motion: reduce)');
  let n = 0;
  function dot(x, y, z, r, c, intensity) {
    if (n >= count) return;
    pos.setXYZ(n, x, y, z);
    pigment.setXYZW(n, c[0], c[1], c[2], intensity);
    radius.setX(n++, r);
  }
  function ribbon(history, fx, now, branch) {
    let tail = null;
    const c = balls[fx.id];
    const duration = c.fade ? 0.44 : 0.36;
    for (let i = history.length - 1; i >= 0; i--) {
      const sample = history[i],
        age = now - sample.t;
      if (sample.at !== fx.at || age > duration || (branch && !sample.split)) break;
      if (sample.hide) {
        tail = null;
        continue;
      }
      const p = sample.ball,
        x = p.x + branch * sample.spread;
      if (tail) {
        const dx = x - tail.x,
          dy = p.y - tail.y,
          dz = p.z - tail.z;
        const len = Math.hypot(dx, dy, dz);
        const segments = Math.min(36, Math.ceil(len / 0.009));
        const color = tint(fx.id, sample.landed, branch);
        const fade = 1 - age / duration;
        const dotted = c.fade && !sample.landed && !branch;
        for (let j = 0; j < segments; j++) {
          const u = j / segments;
          const a = tail.x + u * dx,
            b = tail.y + dy * u,
            d = tail.z + dz * u;
          if (dotted && Math.sin(d * 59) < 0.36) continue;
          const hot = c.speed && (!branch || fx.id === 'HT');
          const alpha = fade * (branch ? 0.66 : 1);
          dot(a, b, d, (hot ? 0.072 : 0.05) * (0.55 + 0.45 * fade), color, 0.17 * alpha);
          dot(a, b, d, 0.018 * (0.6 + 0.65 * fade), color, 0.88 * alpha);
          if (hot && j % 5 === 0) {
            const seed = i * 21 + j * 9;
            dot(
              a + 0.042 * Math.sin(seed),
              b + 0.06 * Math.sin(seed * 0.72),
              d,
              0.009,
              palette.ember,
              0.93 * alpha,
            );
          }
        }
      }
      tail = { x, y: p.y, z: p.z };
    }
  }
  return (state, history) => {
    const { fx, ball, t, burst } = state;
    const quiet = prefersQuiet.matches || state.reduced;
    n = 0;
    material.uniforms.projection.value =
      renderer.domElement.height * camera.projectionMatrix.elements[5];
    group.visible = !!(fx?.id || burst);
    if (!group.visible) return;
    echoes.forEach((orb, i) => {
      orb.visible = !!fx?.split;
      if (!orb.visible) return;
      const direction = i ? 1 : -1;
      const c = tint(fx.id, false, true);
      orb.position.set(ball.x + direction * fx.spread, ball.y, ball.z);
      orb.material.color.setRGB(...c);
      orb.material.emissive.setRGB(...c).multiplyScalar(0.35);
      orb.material.opacity = fx.split;
      dot(orb.position.x, ball.y, ball.z, 0.095, c, 0.55);
      if (!quiet) ribbon(history, fx, t, direction);
    });
    if (fx?.id) {
      const color = tint(fx.id, fx.landed);
      if (!fx.hide) {
        dot(ball.x, ball.y, ball.z, quiet ? 0.085 : 0.14, color, 0.67);
        dot(ball.x, ball.y, ball.z, 0.079, color, 0.9);
        // A fine corona outside the white core. Contrast survives over a sunlit wall.
        for (let i = 0; i < 24; i++) {
          const angle = (i * Math.PI) / 12;
          dot(
            ball.x + 0.026 * Math.cos(angle),
            ball.y + 0.026 * Math.sin(angle),
            ball.z,
            0.013,
            color,
            0.84,
          );
        }
      }
      if (!quiet) ribbon(history, fx, t, 0);
    }
    const age = burst ? t - burst.t : 1;
    if (!quiet && age >= 0 && age < 0.37) {
      const p = age / 0.37,
        c = tint(burst.id, true);
      const kind = balls[burst.id];
      for (let j = 0; j < 14; j++) {
        const a = j * 2.39996;
        for (let i = 0; i < 8; i++) {
          const u = (0.036 + 0.16 * p) * (1 - i * 0.06);
          dot(
            burst.x + u * (Math.sin(a) + (kind.kick ? 0.52 * burst.sign : 0)),
            0.014 + u * (0.3 + Math.sin(3 * a) ** 2) * Math.sin((1 - p) * 2.3),
            burst.z + Math.cos(a) * u,
            0.015,
            c,
            (1 - p) * (1 - i / 9),
          );
        }
      }
    }
    geometry.setDrawRange(0, n);
    sparks.visible = n > 0;
    for (const a of [pos, pigment, radius]) a.needsUpdate = true;
  };
}
