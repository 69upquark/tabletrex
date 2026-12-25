import * as T from "three";
import { atlas, skins, rows, columns, tile } from "./ballSkins.mjs";

// The atlas stores front-facing hemispheres. Project each normal back into its
// tile, keeping the silhouette and specular highlights on the real sphere.
export function ballFinish(material) {
  let loaded = false;
  const map = new T.TextureLoader().load(atlas, () => { loaded = true; });
  map.colorSpace = T.SRGBColorSpace;
  map.flipY = false;
  const cell = new T.Vector2(), spin = new T.Vector2();
  const amount = { value: 0 };
  const base = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + "-etched";
  material.addEventListener("dispose", () => map.dispose());
  material.onBeforeCompile = shader => {
    base.call(material, shader);
    Object.assign(shader.uniforms, {
      ballAtlas: { value: map }, ballCell: { value: cell }, ballTurn: { value: spin }, shell: amount,
    });
    shader.fragmentShader = `
      uniform sampler2D ballAtlas;
      uniform vec2 ballCell;
      uniform vec2 ballTurn;
      uniform float shell;
    ` + shader.fragmentShader.replace("#include <opaque_fragment>", `
      if (shell > 0.) {
        vec3 viewDir = normalize(vViewPosition);
        vec3 rightDir = normalize(cross(vec3(0.,1.,0.),viewDir));
        vec3 n = vec3(dot(normal,rightDir),dot(normal,cross(viewDir,rightDir)),dot(normal,viewDir));
        vec3 rotated = n;
        rotated.xz = mat2(cos(ballTurn.x),sin(ballTurn.x),-sin(ballTurn.x),cos(ballTurn.x))*rotated.xz;
        rotated.yz = mat2(cos(ballTurn.y),sin(ballTurn.y),-sin(ballTurn.y),cos(ballTurn.y))*rotated.yz;
        vec2 uv = .5 + rotated.xy*vec2(.5,-.5);
        vec2 size = vec2(${columns}.,${rows}.);
        float inset = clamp(length(fwidth(uv)),1./${tile}.,.19);
        vec3 ink = texture2D(ballAtlas, (ballCell+clamp(uv, inset,1.-inset))/size).rgb;
        float top = max(0.,dot(n,normalize(vec3(-.55,.75,.68))));
        float rim = pow(clamp(1.-n.z,0.,1.),2.);
        vec3 coat = ink * (.58+.66*top+.26*n.y) + rim * (ink*1.3+.21);
        coat += vec3(1.,.99,.92)*(.19*pow(top,12.)+.79*pow(top,96.));
        coat += vec3(.5,.76,1.)*.27*pow(max(0.,dot(n,normalize(vec3(.85,-.5,.23)))),19.);
        outgoingLight = mix(outgoingLight,coat,shell);
      }
      #include <opaque_fragment>
    `);
  };
  return (id, yaw, pitch, strength = 1) => {
    const skin = skins[id];
    amount.value = skin && loaded ? strength : 0;
    if (!skin) return;
    cell.set(skin.x, skin.y);
    spin.set(yaw, pitch);
    return loaded;
  };
}
