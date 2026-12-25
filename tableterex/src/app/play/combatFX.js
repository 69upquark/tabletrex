import * as T from "three";
import { elements } from "./combat.mjs";

// Geometry is pooled for the whole encounter, including online rematches.
const finishes = new WeakMap();
const palette = {
  Magma: 0xa32210,
  Cryo: 0x1762a9,
  Vampire: 0x830820,
  Mirror: 0x938e83,
  Magnet: 0x174681,
};
// Reuse the rubber's mesh coordinates and reflection. Filter the fine
// markings over a pixel so they stay quiet on the far player's racket.
const inlays = {
  Magma: `
    float crack = abs(sin(q.x+sin(q.y*1.7))+sin(q.y*.78+q.x*.4)+.17*sin(5.*q.x+q.y));
    float width = .067 + fwidth(crack);
    outgoingLight *= .52 + .44*smoothstep(.04,.8,crack);
    outgoingLight += vec3(1.,.19,.012)*(.55*exp(-4.*crack) + .085/width*(1.-smoothstep(0.,width,crack)));
  `,
  Magnet: `
    float rings = length(q+vec2(3.8,2.1))*3.6;
    float pulse = pow(.5+.5*cos(rings),9.) * (1.-smoothstep(.8,3.,fwidth(rings)));
    outgoingLight += vec3(.12,.52,.89)*pulse + vec3(.07,.08,.19)*grazing;
  `,
  Cryo: `
    vec3 axes = vec3(q.y, dot(q,vec2(.866,.5)), dot(q,vec2(.866,-.5)));
    vec3 facet = abs(fract(axes*.52)-.5);
    float ridge = min(min(facet.x,facet.y),facet.z);
    float frost = (1.-smoothstep(.0,.06+fwidth(ridge),ridge))*(1.-smoothstep(.16,.68,fwidth(q.x)));
    outgoingLight *= .86+.28*facet.y+.14*sin(axes.x+axes.z);
    outgoingLight += vec3(.29,.67,.94)*(.62*frost+.17*grazing);
  `,
  Vampire: `
    float veins = 3.1*q.x + 2.4*sin(1.3*q.y+q.x) + sin(q.y*2.9);
    float glossRed = pow(.5+.5*sin(veins),5.)*(1.-smoothstep(.5,3.,fwidth(veins)));
    outgoingLight *= .61 + .4*grazing;
    outgoingLight += vec3(.34,.008,.058)*glossRed + vec3(.31,.025,.12)*lip;
  `,
  Mirror: `
    float skyLine = smoothstep(-.16,.12,reflection.y);
    float glint = abs(reflection.x+.45*reflection.y-.12);
    vec3 chrome = mix(vec3(.17,.11,.09),vec3(.42,.66,.88),skyLine);
    outgoingLight = outgoingLight*.35 + chrome*.73 + vec3(.88,.94,1.)*(1.-smoothstep(.035,.23,glint));
  `,
};
function coat(object, key, red) {
  const mats = [];
  object.traverse((o) => {
    if (!o.isMesh || o.material.name === "Citrus") return;
    const m = o.material;
    if (!finishes.has(m)) finishes.set(m, {
      onBeforeCompile: m.onBeforeCompile, customProgramCacheKey: m.customProgramCacheKey,
    });
    Object.assign(m, finishes.get(m));
    m.needsUpdate = true;
    m.color.set(palette[key] ?? (red ? 0xc62116 : 0x232127));
    mats.push(m);
    if (!palette[key]) return;
    const grain = m.onBeforeCompile;
    m.customProgramCacheKey = () => "combat-" + key;
    m.onBeforeCompile = (shader) => {
      grain.call(m, shader);
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `{ vec2 q = localPoint.xy * 85.; ${inlays[key]} }\n#include <opaque_fragment>`,
      );
    };
  });
  return mats;
}
export function combatFX(scene, club, ball) {
  const add = (o) => {
    scene.add(o);
    o.frustumCulled = false;
    return o;
  };
  const near = [],
    far = [];
  let kit, history = [],
    previous,
    fadeAt = -10;
  const glow = document.createElement("canvas");
  glow.width = glow.height = 64;
  const ctx = glow.getContext("2d"),
    g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "white");
  g.addColorStop(0.38, "#ffffff76");
  g.addColorStop(1, "#ffffff00");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new T.CanvasTexture(glow);
  const overlay = {
    depthWrite: false,
    blending: T.AdditiveBlending,
    transparent: true,
  };
  const mist = add(
    new T.InstancedMesh(
      new T.PlaneGeometry(),
      new T.MeshBasicMaterial({ ...overlay, map: tex, side: T.DoubleSide }),
      96,
    ),
  );
  const sparks = add(
    new T.InstancedMesh(
      new T.OctahedronGeometry(),
      new T.MeshBasicMaterial(overlay),
      42,
    ),
  );
  const xyz = new T.Float32BufferAttribute(new Float32Array(240 * 3), 3);
  const wire = add(
    new T.LineSegments(
      new T.BufferGeometry().setAttribute("position", xyz),
      new T.LineBasicMaterial(overlay),
    ),
  );
  const disc = (inner, outer, color, opacity) => {
    const o = add(
      new T.Mesh(
        new T.RingGeometry(inner, outer, 60),
        new T.MeshBasicMaterial({
          transparent: true,
          depthWrite: false,
          color,
          opacity,
        }),
      ),
    );
    o.rotation.x = -Math.PI / 2;
    return o;
  };
  const pools = [0, 1].map(() => [
    disc(0, 0.18, 0x87ff13, 0.32),
    disc(0.175, 0.18, 0xccff39, 0.9),
  ]);
  const rings = [0, 1, 2].map(() => disc(0.93, 1, 0xffffff, 0.68));
  const scorch = disc(0, 1, 0x421c09, 0.76);
  const matrix = new T.Matrix4(),
    color = new T.Color(),
    white = new T.Color(0xfff7cb);
  function dot(mesh, p, x, y, z, size, tint) {
    const i = mesh.count++;
    matrix.makeScale(size, size, size).setPosition(p.x + x, p.y + y, p.z + z);
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, tint);
  }
  ball.material.transparent = true;
  return ({ t, ball: b, combat: c, player }) => {
    const { tag, team, fx } = c;
    const current = team[0].FH + '/' + team[0].BH + '/' + team[1].FH + '/' + team[1].BH;
    if (kit !== current) {
      kit = current;
      near.length = far.length = 0;
      for (const [list, bat, p] of [
        [near, club.bat, team[0]],
        [far, club.opponent, team[1]],
      ]) {
        list.push(
          ...coat(bat.getObjectByName("BH"), p.FH, true),
          ...coat(bat.getObjectByName("FH"), p.BH, false),
        );
      }
    }
    const age = fx ? t - fx.t : 10;
    const reflect = fx?.mirror && age < 0.12;
    for (const m of near)
      m.emissive.set(team[0].frost ? 0x144b75 : reflect ? 0x868686 : 0);
    for (const m of far)
      m.emissive.set(
        team[1].frost ? 0x144b75 : c.smash ? 0xff5400 : reflect ? 0x868686 : 0,
      );
    for (const [i, pair] of pools.entries())
      for (const o of pair) {
        const pool = team[i].pool;
        o.visible = !!pool;
        if (pool) {
          o.position.set(pool.x, 0.003, pool.z);
          o.material.opacity =
            (o === pair[0] ? 0.32 : 0.85) * (pool.spent ? 0.48 : 1);
        }
      }
    const electric = tag === "Volt" || tag === "Thunder";
    const ice = tag === "Ice" || tag === "Thunder";
    if (previous !== tag || history[0]?.t > t || !tag) history = [];
    previous = tag;
    if (tag) {
      if (tag === "Steam" && history[0] && b.z * history[0].z <= 0) fadeAt = t;
      history.unshift({ x: b.x, y: b.y, z: b.z, t });
      while (t - history.at(-1).t > (ice ? 0.17 : 0.12) || history.length > 32)
        history.pop();
    }
    ball.material.opacity = tag === "Steam" && t - fadeAt < 0.08 ? 0.19 : 1;
    ball.material.color
      .set(tag ? elements[tag][0] : 0xfff9ef)
      .lerp(white, tag ? 0.4 : 0.08);
    ball.material.emissive
      .set(tag ? elements[tag][0] : 0x423729)
      .multiplyScalar(tag ? 0.51 : 1);
    mist.count = sparks.count = 0;
    color.set(electric ? 0x28dfff : tag ? elements[tag][0] : 0xffffff);
    if (tag) {
      dot(mist, b, 0, 0, 0, 0.139, color);
      for (let j = 0; j < 30; j++) {
        const f = j / 30,
          k = Math.min(history.length - 1, f * (history.length - 1));
        const a = history[Math.floor(k)],
          d = history[Math.ceil(k)],
          s = k % 1;
        const x = s * (d.x - a.x),
          y = s * (d.y - a.y),
          z = s * (d.z - a.z);
        const curl = Math.sin(f * 13 + t * 23) * f * 0.022;
        dot(
          mist,
          a,
          x + curl,
          y + (tag === "Fire" ? f * 0.056 : curl),
          z,
          (tag === "Steam" ? 0.088 : 0.057) * (1 - f),
          color,
        );
        if (j % 2 === 0)
          dot(
            sparks,
            a,
            x + curl * 2,
            y + Math.cos(j + t * 9) * f * 0.054,
            z,
            0.0045 * (1 - f),
            ice ? white : color,
          );
      }
    }
    let count = 0;
    const shock = age < 0.14 && ["Volt", "Thunder"].includes(fx?.tag);
    const magnet =
      team[0][player.face > 0 ? "FH" : "BH"] === "Magnet" &&
      Math.hypot(player.x - b.x, player.y - b.y, player.z - b.z) < 0.2;
    if (electric || shock || magnet) {
      const p = shock ? fx : b;
      for (let j = 0; j < 3; j++) {
        let x = p.x,
          y = p.y,
          z = p.z;
        for (let k = 1; k <= 14; k++) {
          const f = k / 14,
            h = history[Math.floor(f * (history.length - 1))] || p;
          xyz.setXYZ(count++, x, y, z);
          x =
            (magnet
              ? p.x + (player.x - p.x) * f
              : shock
                ? p.x + 0.135 * f * Math.cos(j * 2)
                : h.x) +
            0.016 * Math.sin(k * 31.3 + t * 24 + j * 6.7);
          y =
            (magnet
              ? p.y + (player.y - p.y) * f
              : shock
                ? p.y + 0.135 * f * Math.sin(j * 2)
                : h.y) +
            0.023 * Math.cos(k * 12.1 + j * 5 + t * 33);
          z = magnet ? p.z + (player.z - p.z) * f : h.z;
          xyz.setXYZ(count++, x, y, z);
        }
      }
    }
    wire.material.color.set(tag === "Thunder" ? 0xffd948 : 0x65edff);
    xyz.needsUpdate = true;
    wire.geometry.setDrawRange(0, count);
    scorch.visible = fx?.kind === "bounce" && fx.tag === "Fire" && age < 0.35;
    if (scorch.visible) {
      scorch.position.set(fx.x, 0.003, fx.z);
      scorch.scale.setScalar(0.084);
      scorch.material.opacity = 0.77 * (1 - age / 0.35);
    }
    rings.forEach((o, j) => {
      o.visible =
        fx?.kind === "bounce" &&
        age < 0.32 &&
        j <= (fx.tag === "Gravity" ? 2 : 0);
      if (o.visible) {
        o.material.color.set(elements[fx.tag][0]);
        o.position.set(fx.x, 0.005, fx.z);
        o.scale.setScalar((age + 0.06) * (0.83 - 0.23 * j));
        o.material.opacity = 1 - age / 0.32;
      }
    });
    if (c.shatter < 0.35 || (age < 0.18 && fx?.tag)) {
      const shatter = c.shatter < 0.35,
        p = shatter ? { x: b.x, y: 0.03, z: -1.12 } : fx;
      const u = shatter ? c.shatter : age;
      for (let j = 0; j < 24; j++) {
        color.set(
          shatter ? (j % 3 ? 0xa7ebff : 0xff7114) : elements[fx.tag][0],
        );
        dot(
          sparks,
          p,
          Math.cos(j * 7) * u,
          Math.sin(j) * u + u * (1.8 - 4 * u),
          Math.sin(j * 2) * u,
          (shatter ? 0.018 : 0.009) * (1 - u / 0.36),
          color,
        );
      }
    }
    for (const m of [mist, sparks]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  };
}
