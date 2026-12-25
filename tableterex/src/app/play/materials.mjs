import * as T from 'three';

// One repeatable, mipmapped channel for all surfaces. Bind-space coordinates
// keep the grain on the mesh as the player bends or turns.
export function grainTexture() {
  const pixels = new Uint8Array(256 * 256);
  let seed = 42;
  for (let i = 0; i < pixels.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    pixels[i] = seed >>> 24;
  }
  const map = new T.DataTexture(pixels, 256, 256, T.RedFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

// Preserve Three's physical lighting, skinning, shadow and colour-space
// passes. Combat adds its rubber patterns after this surface finish.
function shade(material, key, { uniforms = {}, declarations = '', albedo = '', finish = '' }) {
  material.customProgramCacheKey = () => 'rally-' + key;
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = 'varying vec3 localPoint;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nlocalPoint = position;',
    );
    shader.fragmentShader = 'varying vec3 localPoint;\n' + declarations + '\n' + shader.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + albedo)
      .replace('#include <opaque_fragment>', finish + '\n#include <opaque_fragment>');
  };
}

// A warm key from the left windows and a cooler edge from the high lights.
// Reuse the same shading on the single-material textured and vertex-colour rigs.
const edgeLight = `
  vec3 Nw = inverseTransformDirection(normal, viewMatrix);
  float facing = clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
  float grazing = (1. - facing) * (1. - facing);
  float sky = smoothstep(-.68, .84, Nw.y);
  float back = smoothstep(-.2, .85, dot(Nw, normalize(vec3(.78,.52,-.61))));
  vec3 rimLight = mix(vec3(1.,.51,.23), vec3(.42,.78,1.), back)
    * grazing * (.24 + .76*sky);
`;

export function dress(actor, solar = false) {
  const model = actor.getObjectByName('Kai');
  model.frustumCulled = false;
  model.castShadow = model.receiveShadow = true;
  const material = model.material = model.material.clone();
  material.roughness = .82;
  if (material.map) material.map.anisotropy = 4;
  // The exported sheet is base colour only. It shouldn't emit its own light.
  material.emissiveMap = null;
  material.emissive.set(0);
  const impact = { value: 0 };
  shade(material, 'player-sheet', {
    declarations: 'uniform float impact; uniform bool solar;',
    uniforms: { impact, solar: { value: solar } },
    finish: edgeLight + `
      vec3 base = diffuseColor.rgb;
      float face = smoothstep(1.39, 1.57, localPoint.y);
      float warm = smoothstep(.012, .095, base.r - base.g) * smoothstep(.001, .032, base.g - base.b);
      float hair = face * (1. - smoothstep(.018, .105, max(base.r,base.g)));
      float cloth = (1. - warm) * (1. - face);
      if (solar) {
        float kit = smoothstep(.91, .96, localPoint.y) * (1. - smoothstep(1.36, 1.43, localPoint.y));
        float stripe = smoothstep(.028,.034,abs(localPoint.y - 1.16 + localPoint.x * .55));
        vec3 gold = mix(vec3(.02,.04,.075),vec3(1.,.51,.045),stripe);
        base = mix(base, gold * (.55 + dot(base,vec3(.26,.63,.11))), kit * cloth);
      }
      float window = smoothstep(-.65, .86, dot(Nw, normalize(vec3(-.72,.66,.53))));
      float hem = smoothstep(.02,.42,localPoint.y);
      // The source palette already carries contact shadows. Keep the soft
      // bounce neutral so the cream jersey and mint piping retain their hue.
      vec3 fill = base * mix(vec3(.62,.59,.62),vec3(1.05,1.04,1.04),window);
      fill += base * (vec3(.06,.09,.13)*sky + .08*face);
      outgoingLight = mix(outgoingLight, fill, .62) * (.94 + .06*hem);
      outgoingLight += base * vec3(.13,.069,.034) * (1. - window) * warm;
      outgoingLight += rimLight * (.048 + .067*cloth + .085*hair + .17*base);
      float crest = max(0., dot(Nw, normalize(vec3(-.28,.87,.4))));
      outgoingLight += vec3(.018,.017,.027) * hair * pow(crest, 6.);
      outgoingLight += vec3(1.,.22,.052) * impact * (.11 + .51*grazing);
    `,
  });
  return impact;
}

const finishes = {
  rubber: {
    albedo: `
      vec2 rubberUV = localPoint.xy;
      float pebble = texture2D(grain, rubberUV*2.9).r - .5;
      float fine = texture2D(grain, rubberUV*7.4).r - .5;
      float lip = smoothstep(.068,.077,length(rubberUV * vec2(1.,.94)));
      diffuseColor.rgb *= 1. + .23*pebble + .13*fine + .11*lip;
    `,
    finish: edgeLight + `
      vec3 reflection = inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float panel = max(0.,dot(reflection,normalize(vec3(-.55,.66,.48))));
      float satin = .074*pow(panel, 7.) + .14*grazing + .027*lip;
      outgoingLight += vec3(1.,.91,.86) * satin * (1. + .46*pebble);
      outgoingLight += rimLight * .12;
    `,
  },
  timber: {
    albedo: `
      vec2 wood = localPoint.xy;
      float fibre = texture2D(grain, wood*vec2(4.3,.16)).r - .5;
      float curl = 1480.*wood.x + 1.7*sin(61.*wood.y) + fibre*3.;
      diffuseColor.rgb *= 1. + .29*fibre + .09*sin(curl)*(1.-smoothstep(.6,3.,fwidth(curl)));
    `,
    finish: edgeLight + 'outgoingLight += rimLight * .17;',
  },
  knit: {
    albedo: `
      vec2 stitch = vec2(localPoint.x + localPoint.y, localPoint.z);
      float yarn = texture2D(grain, stitch * vec2(1.8,6.)).r;
      float rib = 2250.*stitch.x;
      diffuseColor.rgb *= .88 + .24*yarn + .14*sin(rib)*(1.-smoothstep(.75,3.,fwidth(rib)));
    `,
    finish: edgeLight + 'outgoingLight += rimLight * .15;',
  },
  skin: {
    albedo: `
      vec2 handUV = localPoint.xy + localPoint.z*vec2(.48,.81);
      float pore = texture2D(grain, handUV*4.2).r - .5;
      diffuseColor.rgb *= 1. + .049*pore;
    `,
    finish: edgeLight + `
      vec3 bounce = mix(vec3(.7,.46,.36),vec3(1.08,.96,.87),sky);
      outgoingLight = mix(outgoingLight, diffuseColor.rgb * bounce, .29);
      outgoingLight += diffuseColor.rgb * vec3(.2,.065,.033) * (1. - sky);
      outgoingLight += rimLight * (.072 + .2*diffuseColor.rgb);
    `,
  },
  ball: {
    finish: edgeLight + `
      float highlight = max(0.,dot(normal,normalize(vec3(-.42,.59,.7))));
      outgoingLight = mix(outgoingLight,diffuseColor.rgb*vec3(.46,.72,.89),.28*(1.-sky));
      outgoingLight += vec3(1.,.93,.77) * (.57*pow(highlight,23.) + .13*grazing);
      outgoingLight *= .8 + .2*smoothstep(0.,.32,facing);
    `,
  },
  steel: {
    finish: edgeLight + `
      float band = 1. - smoothstep(.07,.24,abs(Nw.y-.54));
      outgoingLight += vec3(.52,.68,.86) * (.038*sky + .13*band + .075*grazing);
    `,
  },
  oak: {
    albedo: `
      vec2 board = localPoint.xz;
      float ring = texture2D(grain, board*vec2(2.6,.07)).r;
      diffuseColor.rgb *= .76 + .42*ring;
    `,
  },
  leaves: {
    albedo: `
      float tip = smoothstep(-.34,.66,localPoint.y);
      float mottle = texture2D(grain,localPoint.xy*.13).r;
      diffuseColor.rgb *= mix(vec3(.29,.38,.48),vec3(1.39,1.41,.96),tip)*(.63+.64*mottle);
    `,
    finish: edgeLight + 'outgoingLight += rimLight*.12*tip;',
  },
  slats: {
    albedo: `
      float rail = exp(-4.5*abs(localPoint.y-.63));
      float cut = smoothstep(4.215,4.25,abs(localPoint.x));
      diffuseColor.rgb *= .93 - .52*cut;
      diffuseColor.rgb += vec3(.088,.022,.004)*rail;
    `,
  },
};

// Soft window images in the matte tabletop. The net casts a narrow shadow
// across the playing surface. The moving highlight follows the actual ball.
const table = {
  declarations: 'uniform vec3 ballPoint; uniform vec3 ballGlow;',
  albedo: `
    vec2 p = localPoint.xz;
    float speck = texture2D(grain,p*1.75).r - .5;
    float pigment = texture2D(grain,p*.23).r - .5;
    float edge = 1. - smoothstep(.0,.078,.7625-abs(p.x));
    float wash = smoothstep(-1.,.91,-p.x-.31*p.y);
    diffuseColor.rgb *= .8 + .39*wash + .13*edge + .135*speck + .052*pigment;
  `,
  finish: `
    p.x *= tableScale;
    vec3 eye = normalize(cameraPosition - vec3(p.x, localPoint.y, p.y));
    vec3 ray = reflect(-eye,vec3(0.,1.,0.));
    vec2 panes = p + ray.xz * (1.46/max(.12,ray.y));
    float window = 1. - smoothstep(.14,1.8,abs(abs(panes.y)-5.32));
    float light = 1.-smoothstep(.2,.52,abs(fract(panes.x*.82)-.5));
    float streak = exp(-5.8*abs(p.x+.48+p.y*.24));
    float gloss = pow(1.-clamp(eye.y,0.,1.),3.);
    outgoingLight += vec3(.23,.46,.61) * gloss * (.18+.045*speck);
    outgoingLight += vec3(.21,.18,.135) * window * (.12+.29*light);
    outgoingLight += vec3(.036,.052,.063)*streak;
    outgoingLight *= 1.-.41*exp(-abs(p.y)*14.)-.12*exp(-abs(p.y+.071)*74.);
    float height = clamp(ballPoint.y,0.,1.);
    vec2 spot = (p-ballPoint.xz)/(.042+.31*height);
    outgoingLight += ballGlow * exp(-dot(spot,spot)) / (1.+13.*height);
  `,
};

const floor = {
  albedo: `
    vec2 p = localPoint.xz;
    float grit = texture2D(grain,p*.51).r + texture2D(grain,p*.048).r - 1.;
    vec2 panel = abs(fract(p*.84) - .5);
    float joint = smoothstep(.493,.5,max(panel.x,panel.y));
    vec2 w = abs(fract(vec2((p.x+.48*p.y)*.8,p.y*.53))-.5);
    vec2 mask = 1.-smoothstep(vec2(.36),vec2(.51),w);
    float patches = mask.x*mask.y*(1.-smoothstep(-3.9,-.75,p.x-.28*p.y));
    diffuseColor.rgb *= vec3(.39,.44,.54)*(.91+.46*grit-.21*joint)
      + vec3(1.25,.86,.53)*patches;
    diffuseColor.rgb *= .46 + .54*smoothstep(0.,1.,5.46-abs(p.y));
    diffuseColor.rgb *= .49 + .51*smoothstep(0.,.96,4.26-abs(p.x));
    vec2 feet = abs(p)-vec2(.575 * tableScale,1.06);
    diffuseColor.rgb *= 1.-.69*exp(-10.*length(feet));
    diffuseColor.rgb *= 1.-.48*exp(-5.*pow(abs(3.9-abs(p.x)),2.));
  `,
  finish: `
    float stripe = exp(-2.7*abs(p.x+.33*p.y+2.35));
    outgoingLight += vec3(.15,.097,.05)*stripe*patches;
    float grazing = 1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    outgoingLight += vec3(.021,.027,.039)*grazing*grazing;
  `,
};

// Project the lower part of the same photograph across the horizontal floor.
// Both surfaces meet at z = -5.485. Compress the nearest strip to keep the
// texture inside the photo under the table and on portrait displays.
const venueFloor = {
  declarations: 'uniform sampler2D hallPhoto; uniform float seam;',
  albedo: `
    vec2 p = localPoint.xz;
    float depth = max(1., 2.76 - p.y);
    float spread = 8.245 / depth;
    float u = .5 + p.x * spread / 8.6;
    float t = max(0., spread - 1.) * .299;
    float v = seam / (1. + t / seam + pow(t / seam, 2.));
    // Soften far reflections as they approach the camera. A rougher
    // foreground avoids stretched highlights on very tall viewports.
    float nearFloor = smoothstep(-1.8, 1.9, p.y);
    vec2 sampleUV = vec2(1.-abs(mod(u,2.)-1.), v);
    vec3 photo = texture2D(hallPhoto, sampleUV, nearFloor * 4.8).rgb;
    vec3 base = texture2D(hallPhoto, vec2(.5, .12), 5.).rgb;
    photo = mix(photo, base, nearFloor * .83);
    float grit = texture2D(grain, p*.51).r - .5;
    vec2 feet = abs(p) - vec2(.575*tableScale, 1.06);
    float ao = 1. - .68*exp(-10.*length(feet));
    ao *= .52 + .48*smoothstep(0.,.88,4.25-abs(p.x));
    diffuseColor.rgb = photo * ao * (.81 - .21 * nearFloor + .23 * grit);
  `,
};

export function courtMaterials(palette, tex, tableScale = 1, venue) {
  const grain = { value: tex };
  const uniforms = { grain, tableScale: { value: tableScale } };
  const ballPoint = new T.Vector3();
  const ballGlow = new T.Color();
  const uses = {
    Forehand: 'rubber', Backhand: 'rubber', Limba: 'timber', Walnut: 'timber',
    Cuff: 'knit', PlayerSkin: 'skin', Nail: 'skin', Oak: 'oak', Steel: 'steel',
    Slats: 'slats', Fern: 'leaves', Surface: 'court', Concrete: 'floor',
  };
  for (const [id, key] of Object.entries(uses)) {
    const roomFloor = key === 'floor' && venue;
    const pass = roomFloor ? venueFloor : key === 'court' ? table : key === 'floor' ? floor : finishes[key];
    shade(palette.get(id), roomFloor ? 'venue-floor' : key, {
      ...pass,
      declarations: 'uniform sampler2D grain; uniform float tableScale;\n' + (pass.declarations || ''),
      uniforms: roomFloor
        ? { ...uniforms, hallPhoto: { value: venue.map }, seam: { value: venue.seam } }
        : key === 'court'
        ? { ...uniforms, ballPoint: { value: ballPoint }, ballGlow: { value: ballGlow } }
        : uniforms,
    });
  }
  return (ball, powered) => {
    ballPoint.copy(ball.position);
    ballGlow.copy(ball.material.emissive).multiplyScalar(
      ball.visible && ball.position.y > 0 ? (powered ? .56 : .96) * ball.material.opacity : 0,
    );
  };
}

export function ballMaterial(original) {
  const ball = original.clone();
  ball.roughness = .48;
  ball.emissive.set(0x423729);
  shade(ball, 'ball', finishes.ball);
  return ball;
}

// Preserve the dimensions and thread spacing of the Blender net. Integrate
// the grid over a pixel footprint so it fades to a stable mesh at long range.
export function netWeave(net) {
  net.geometry = new T.PlaneGeometry(1.78, .146).translate(0,.074,0);
  net.material = new T.MeshBasicMaterial({
    color: 0x192333, transparent: true, side: T.DoubleSide, depthWrite: false,
    forceSinglePass: true,
  });
  shade(net.material, 'net', {
    albedo: `
      vec2 grid = (localPoint.xy + vec2(.89,-.003))/vec2(1.78/163.,.0109);
      vec2 footprint = max(fwidth(grid),vec2(.001));
      vec2 d = abs(fract(grid+.5)-.5);
      vec2 threads = clamp((.1-d)/footprint+.5,0.,1.);
      threads = mix(threads,vec2(.2),smoothstep(vec2(.23),vec2(.97),footprint));
      diffuseColor.a *= 1.-(1.-threads.x)*(1.-threads.y);
      diffuseColor.rgb += vec3(.014,.017,.023)*threads.y;
    `,
  });
}
