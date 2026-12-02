import * as THREE from 'three';
import { createRng } from '../../utils/random';

let tex: THREE.Texture | null = null;

/**
 * A tileable brush-dab texture (grey around 0.5): thin, slightly curved strokes painted side by side.
 * The ground shader orients it along the slope and fades it with distance so it never shimmers.
 */
export function brushStrokeTexture(): THREE.Texture {
  if (tex) return tex;
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgb(128,128,128)';
  ctx.fillRect(0, 0, S, S);
  const rng = createRng(4711);
  for (let i = 0; i < 2600; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const len = 14 + rng() * 26;
    const w = 2 + rng() * 3.5;
    const a = (rng() - 0.5) * 0.45;
    const v = rng() < 0.5 ? 150 + rng() * 60 : 70 + rng() * 45;
    ctx.fillStyle = `rgba(${v},${v},${v},${0.16 + rng() * 0.22})`;
    for (const dx of [0, S, -S])
      for (const dy of [0, S, -S]) {
        ctx.save();
        ctx.translate(x + dx, y + dy);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.ellipse(0, 0, len / 2, w / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
  }
  tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

export const paintUniforms = {
  uTime: { value: 0 },
};

/** Painted ground: brush strokes that follow the slope, fading with distance, and drifting cloud shade. */
export function paintGroundMaterial(mat: THREE.Material, opts: { strength?: number; scale?: number; cloudShade?: boolean } = {}): THREE.Material {
  const strength = (opts.strength ?? 0.55).toFixed(3);
  const scale = (opts.scale ?? 0.45).toFixed(3);
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uStrokes = { value: brushStrokeTexture() };
    shader.uniforms.uTime = paintUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPW;\nvarying vec3 vPN;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvPW = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvPN = normalize(mat3(modelMatrix) * objectNormal);');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uStrokes; uniform float uTime;
        varying vec3 vPW; varying vec3 vPN;
        float pvHash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
        float pvNoise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);
          return mix(mix(pvHash(i), pvHash(i+vec2(1,0)), f.x), mix(pvHash(i+vec2(0,1)), pvHash(i+vec2(1,1)), f.x), f.y); }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          // stroke direction: down the slope, or a gentle swirl on flat ground
          vec2 down = -vPN.xz;
          float sl = length(down);
          vec2 swirl = vec2(sin(vPW.z * 0.07 + 1.3), cos(vPW.x * 0.06 - 0.4));
          vec2 dir = normalize(mix(swirl, down / max(sl, 1e-4), smoothstep(0.04, 0.2, sl)));
          vec2 side = vec2(-dir.y, dir.x);
          vec2 suv = vec2(dot(vPW.xz, dir), dot(vPW.xz, side)) * ${scale};
          float s = texture2D(uStrokes, suv).r - 0.5;
          float s2 = texture2D(uStrokes, suv * 0.37 + 0.13).r - 0.5;
          float dist = length(vPW.xz - cameraPosition.xz);
          float fade = 1.0 - smoothstep(14.0, 42.0, dist);
          diffuseColor.rgb *= 1.0 + (s * fade + s2 * 0.5) * ${strength};
          ${opts.cloudShade === false ? '' : `
          float cl = pvNoise(vPW.xz * 0.035 + vec2(uTime * 0.012, uTime * 0.006)) * 0.65 + pvNoise(vPW.xz * 0.09 - uTime * 0.01) * 0.35;
          float shadeK = smoothstep(0.58, 0.68, cl) * 0.28;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.78, 0.95), shadeK);`}
        }`,
      );
  };
  mat.customProgramCacheKey = () => `paintground-${strength}-${scale}-${opts.cloudShade}`;
  return mat;
}
