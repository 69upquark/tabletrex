import * as T from "three";
import { ballFinish } from "./ballFinish";
import { powers, recipes, bases } from "./fusion.mjs";
import { elements } from "./combat.mjs";

// Geometry is pooled for the whole encounter, including online rematches.
const finishes = new WeakMap();
const palette = {
  Cyclone: 0x007d81,
  Lotus: 0xa82861,
  Prism: 0x492f93,
  Magma: 0xa32210,
  Cryo: 0x1762a9,
  Vampire: 0x830820,
  Mirror: 0x938e83,
  Magnet: 0x174681,
};
// Reuse the rubber's mesh coordinates and reflection. Filter the fine
// markings over a pixel so they stay quiet on the far player's racket.
const inlays = {
  Cyclone: `
    float angle = atan(q.y,q.x+.001);
    float band = .5+.5*cos(angle*4.+length(q)*2.35);
    outgoingLight += vec3(.04,.83,.69)*(pow(band,5.)*.67+grazing*.23);
  `,
  Lotus: `
    float petal = abs(length(q)-2.8-1.6*cos(6.*atan(q.y,q.x+.001)));
    outgoingLight += vec3(.9,.26,.42)*(exp(-petal*3.)+.19*grazing);
  `,
  Prism: `
    float facet = floor(q.x*.86+q.y*.54);
    vec3 spectrum = .5+.5*cos(vec3(.3,2.4,4.4)+facet+reflection.y*4.);
    outgoingLight += spectrum*(.24+.58*grazing);
  `,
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
// Primary trails have distinct silhouettes. The second charge draws its own
// pattern on top, with a wider radius, so swapping the pair changes the shot.
function strand(dot, mesh, a, x, y, z, type, j, t, tint, accent) {
  const f = j / 30, w = (accent ? .047 : .029) * f;
  const phase = f * 15 - t * 16 + (accent ? Math.PI : 0);
  const sin = Math.sin(phase), cos = Math.cos(phase);
  let dx = 0, dy = 0, scale = 1;
  switch (type) {
    case "Fire": dx = w*sin; dy = w*(2+cos); break;
    case "Ice": dx = w*(j%2 ? -1 : 1); dy = w*Math.abs(sin); scale = j%3 ? .58 : 1.25; break;
    case "Volt": dx = w*Math.sin(j*14+t*34); dy = w*Math.cos(5*j+t*21); break;
    case "Venom": dx = w*cos; dy = -w*f*3; scale = .76+.4*sin; break;
    case "Gravity": dx = cos*w*1.6; dy = sin*w*1.6; break;
    case "Gale": dx = sin*w*2.3; dy = w*.34*cos; break;
    case "Bloom": dx = w*sin*Math.sin(phase*3); dy = w*cos*Math.sin(phase*3); break;
    case "Echo": scale = 1+.65*cos; dx = w*.55*sin; dy = -dx; break;
  }
  dot(mesh, a, x+dx, y+dy, z, (accent ? .044 : .059)*(1-f)*scale, tint);
}

export function combatFX(scene, club, ball) {
  const add = (o) => {
    scene.add(o);
    o.frustumCulled = false;
    return o;
  };
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const secondary = new T.Color();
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
  const skin = ballFinish(ball.material);
  return ({ t, ball: b, combat: c, player }) => {
    const { team, fx } = c;
    const tag = c.flare || c.tech?.color || c.tag || c.heat;
    const power = tag || c.armed;
    // Keep some of the bright original finish during flight for visibility.
    skin(c.tag || power, reduced ? 0 : tag ? t * 4 : .16 * Math.sin(t * 2), 0, tag ? .56 : .96);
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
      if(c.winding) m.emissive.set(elements[c.winding][0]).multiplyScalar(.32);
      else m.emissive.set(team[0].frost ? 0x144b75 : reflect ? 0x868686 : 0);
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
    // Give power returns a character trail and a stroke-specific second strand.
    // The ball itself keeps its actual rubber finish if that also triggered.
    const pair = c.tech ? [tag, ["Fire","Ice","Gale","Gravity"][c.tech.slot]] : recipes[tag];
    const core = pair?.[0] || tag, accent = pair?.[1];
    const electric = core === "Volt" || accent === "Volt";
    const ice = core === "Ice";
    const veil = powers[tag]?.mist;
    if (previous !== tag || history[0]?.t > t || !tag) history = [];
    previous = tag;
    if (tag) {
      if (veil && history[0] && b.z * history[0].z <= 0) fadeAt = t;
      history.unshift({ x: b.x, y: b.y, z: b.z, t });
      while (t - history.at(-1).t > (ice ? 0.17 : 0.12) || history.length > 32)
        history.pop();
    }
    ball.material.opacity = veil && t - fadeAt < 0.08 ? 0.19 : 1;
    ball.material.color
      .set(power ? elements[power][0] : 0xfff9ef)
      .lerp(white, tag ? 0.4 : power ? 0.08 : 0);
    ball.material.emissive
      .set(power ? elements[power][0] : 0x423729)
      .multiplyScalar(tag ? 0.51 : power ? .22 : 1);
    if (c.aurora && !power) {
      ball.material.color.setHSL(reduced ? .5 : (t * .22) % 1, .87, .79);
      ball.material.emissive.set(0x136982);
    }
    mist.count = sparks.count = 0;
    if (c.decoy && !reduced) {
      color.set(0xd6b7ff);
      for (const side of [-1, 1]) {
        dot(mist, b, side * .16, .025 * side, 0, .081, color);
        dot(sparks, b, side * .16, .025 * side, 0, .015, color);
      }
    }
    if (c.armed) {
      const orbs = recipes[c.armed] || [c.armed];
      for (let j = 0; j < orbs.length; j++) {
        const a = j * Math.PI + (reduced ? 0 : 3 * t);
        const x = .034 * Math.cos(a), y = .019 * Math.sin(a);
        color.set(elements[orbs[j]][0]);
        dot(mist, b, x, y, .025, .042, color);
        dot(sparks, b, x, y, .025, .005, color);
      }
    }
    color.set(core ? elements[core][0] : 0xffffff);
    if (pair) secondary.set(elements[accent][0]);
    if (tag) {
      dot(mist, b, 0, 0, 0, 0.139, color);
      if (pair) dot(mist, b, 0, 0, 0, .093, secondary);
      for (let j = 0; j < (reduced ? 9 : 30); j++) {
        const f = j / 30,
          k = Math.min(history.length - 1, f * (history.length - 1));
        const a = history[Math.floor(k)],
          d = history[Math.ceil(k)],
          s = k % 1;
        const x = s * (d.x - a.x),
          y = s * (d.y - a.y),
          z = s * (d.z - a.z);
        const curl = Math.sin(f * 13 + t * 23) * f * 0.022;
        strand(dot, mist, a, x, y, z, core, j, t, color, false);
        if (pair) strand(dot, mist, a, x, y, z, accent, j, t, secondary, true);
        if (!reduced && j % 2 === 0)
          dot(
            sparks,
            a,
            x + curl * 2,
            y + Math.cos(j + t * 9) * f * 0.054,
            z,
            0.0045 * (1 - f),
            ice ? white : pair ? secondary : color,
          );
      }
    }
    let count = 0;
    const impact = recipes[fx?.tag];
    // Use the same pooled rings and particles for all four silhouettes.
    const slot = reduced ? undefined : fx?.slot;
    const shock = age < 0.14 && (fx?.tag === "Volt" || impact?.includes("Volt"));
    const magnet =
      team[0][player.face > 0 ? "FH" : "BH"] === "Magnet" &&
      Math.hypot(player.x - b.x, player.y - b.y, player.z - b.z) < 0.2;
    if (!reduced && (electric || shock || magnet)) {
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
    scorch.visible = fx?.kind === "bounce" && (fx.tag === "Fire" || impact?.[0] === "Fire") && age < 0.35;
    if (scorch.visible) {
      scorch.position.set(fx.x, 0.003, fx.z);
      scorch.scale.setScalar(0.084);
      scorch.material.opacity = 0.77 * (1 - age / 0.35);
    }
    rings.forEach((o, j) => {
      o.visible =
        fx?.kind === "bounce" &&
        age < 0.32 &&
        j <= (slot != null || impact || fx.tag === "Gravity" ? 2 : 0);
      if (o.visible) {
        o.material.color.set(elements[impact?.[j] || fx.tag][0]);
        o.position.set(fx.x, 0.005, fx.z);
        const radius = (age + 0.06) * (0.83 - 0.23 * j);
        o.scale.set(radius, impact && j === 1 ? radius*.6 : radius, 1);
        o.rotation.z = impact ? bases.indexOf(impact[1]) * Math.PI/8 : 0;
        if (slot === 0) {
          // Spearhead along the direction of travel.
          o.scale.set(radius * .43, radius * 1.6, 1);
          o.position.z -= age * .45;
        } else if (slot === 1) {
          o.scale.set(radius * 1.3, radius * .42, 1);
          o.position.y += j * age * .38;
        } else if (slot === 2) {
          o.scale.set(radius * 1.3, radius * .5, 1);
          o.rotation.z = j * Math.PI / 3 + age * 10 * Math.sign(fx.x);
        } else if (slot === 3) {
          o.scale.setScalar((.32 - age) * (.68 - .15 * j));
        }
        o.material.opacity = 1 - age / 0.32;
      }
    });
    if (!reduced && (c.shatter < 0.35 || (age < 0.18 && fx?.tag))) {
      const shatter = c.shatter < 0.35,
        p = shatter ? { x: b.x, y: 0.03, z: -1.12 } : fx;
      const u = shatter ? c.shatter : age;
      for (let j = 0; j < 24; j++) {
        color.set(
          shatter ? (j % 3 ? 0xa7ebff : 0xff7114) : elements[impact?.[j%2] || fx.tag][0],
        );
        const angle = j * Math.PI / 12 + u * 14;
        const pattern = shatter ? undefined : slot;
        let x = Math.cos(j * 7) * u, y = Math.sin(j) * u + u * (1.8 - 4 * u), z = Math.sin(j * 2) * u;
        if (pattern === 0) {
          x *= .48;
          z = -u * (1 + j % 4);
        } else if (pattern === 1) {
          x = Math.cos(angle) * u * 1.4;
          y = (1 + Math.sin(angle)) * u;
          z = 0;
        } else if (pattern === 2) {
          x = Math.cos(angle) * u;
          y = (j % 6) * u * .4;
          z = Math.sin(angle) * u;
        } else if (pattern === 3) {
          x = Math.cos(angle) * (.18 - u);
          z = Math.sin(angle) * (.18 - u);
          y *= .22;
        }
        dot(
          sparks,
          p,
          x, y, z,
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
