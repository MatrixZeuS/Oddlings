import * as THREE from 'three';
import { Effect, EffectAttribute, Pass } from 'postprocessing';
import { INK_LAYER, idMaterial, inkMeshes } from './ink';

/** Renders opted-in meshes with flat id colours (+ their own depth) for the ink and paint passes. */
export class LineIdPass extends Pass {
  readonly target: THREE.WebGLRenderTarget;
  private readonly scene3: THREE.Scene;
  private readonly cam: THREE.Camera;
  private readonly saved = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();

  constructor(scene: THREE.Scene, camera: THREE.Camera) {
    super('LineIdPass');
    this.scene3 = scene;
    this.cam = camera;
    this.needsSwap = false;
    this.target = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, type: THREE.UnsignedByteType });
    this.target.depthTexture = new THREE.DepthTexture(1, 1);
    this.target.texture.name = 'LineId';
  }

  override render(renderer: THREE.WebGLRenderer): void {
    const scene = this.scene3;
    const cam = this.cam;
    const mask = cam.layers.mask;
    const bg = scene.background;
    const fog = scene.fog;
    const ov = scene.overrideMaterial;
    for (const m of inkMeshes) {
      if (!m.parent) {
        inkMeshes.delete(m);
        continue;
      }
      this.saved.set(m, m.material);
      m.material = idMaterial(m.userData.inkId ?? 1);
    }
    cam.layers.set(INK_LAYER);
    scene.background = null;
    scene.fog = null;
    scene.overrideMaterial = null;
    const prevTarget = renderer.getRenderTarget();
    const prevClear = renderer.getClearColor(new THREE.Color());
    const prevAlpha = renderer.getClearAlpha();
    const prevShadow = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(this.target);
    renderer.setClearColor(0x000000, 0);
    renderer.clear(true, true, false);
    renderer.render(scene, cam);
    renderer.setRenderTarget(prevTarget);
    renderer.setClearColor(prevClear, prevAlpha);
    renderer.shadowMap.autoUpdate = prevShadow;
    for (const [m, mat] of this.saved) m.material = mat;
    this.saved.clear();
    cam.layers.mask = mask;
    scene.background = bg;
    scene.fog = fog;
    scene.overrideMaterial = ov;
  }

  override setSize(width: number, height: number): void {
    this.target.setSize(width, height);
  }

  override dispose(): void {
    this.target.dispose();
    super.dispose();
  }
}

/**
 * Painterly brush filter: a 4-sector Kuwahara that rounds the frame into strokes. Skips the sky,
 * and keeps inked objects (creatures, eggs…) mostly crisp so faces stay readable.
 */
const kuwaharaFrag = /* glsl */ `
uniform float radius;
uniform sampler2D idMap;
uniform sampler2D idDepth;
uniform float strength;

void quadrant(vec2 uv, vec2 dir, inout vec3 bestMean, inout float bestVar) {
  vec3 sum = vec3(0.0);
  vec3 sq = vec3(0.0);
  float n = 0.0;
  for (int x = 0; x <= 4; x++) {
    for (int y = 0; y <= 4; y++) {
      if (float(x) > radius || float(y) > radius) continue;
      vec3 c = texture2D(inputBuffer, uv + vec2(float(x), float(y)) * dir * texelSize).rgb;
      sum += c;
      sq += c * c;
      n += 1.0;
    }
  }
  vec3 mean = sum / n;
  vec3 v = abs(sq / n - mean * mean);
  float var = v.r + v.g + v.b;
  if (var < bestVar) { bestVar = var; bestMean = mean; }
}

void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  if (depth > 0.99999 || radius < 0.5) { outputColor = inputColor; return; }
  vec3 bestMean = inputColor.rgb;
  float bestVar = 1e9;
  quadrant(uv, vec2(-1.0, -1.0), bestMean, bestVar);
  quadrant(uv, vec2( 1.0, -1.0), bestMean, bestVar);
  quadrant(uv, vec2(-1.0,  1.0), bestMean, bestVar);
  quadrant(uv, vec2( 1.0,  1.0), bestMean, bestVar);
  // inked objects that are actually visible stay mostly crisp
  vec4 id = texture2D(idMap, uv);
  float own = (id.g > 0.5 && texture2D(idDepth, uv).r <= depth + 0.00005) ? 1.0 : 0.0;
  float k = strength * (1.0 - own * 0.8);
  outputColor = vec4(mix(inputColor.rgb, bestMean, k), inputColor.a);
}
`;

export class PaintEffect extends Effect {
  constructor(idPass: LineIdPass, radius = 3) {
    super('PaintEffect', kuwaharaFrag, {
      attributes: EffectAttribute.CONVOLUTION | EffectAttribute.DEPTH,
      uniforms: new Map<string, THREE.Uniform>([
        ['radius', new THREE.Uniform(radius)],
        ['strength', new THREE.Uniform(1)],
        ['idMap', new THREE.Uniform(idPass.target.texture)],
        ['idDepth', new THREE.Uniform(idPass.target.depthTexture)],
      ]),
    });
  }
  set radius(v: number) {
    this.uniforms.get('radius')!.value = v;
  }
}

/** Ink lines between different line ids, only where nothing stands in front. */
const inkFrag = /* glsl */ `
uniform sampler2D idMap;
uniform sampler2D idDepth;
uniform float thickness;
uniform vec3 inkColor;

float edgeAt(vec2 uv, vec2 o, float myId, float myD) {
  vec4 n = texture2D(idMap, uv + o);
  bool different = n.g < 0.5 || abs(n.r - myId) > 0.6 / 255.0;
  if (!different) return 0.0;
  // something else in front at the neighbour (grass, a prop…)? then no line there
  float sceneD = readDepth(uv + o);
  if (sceneD < myD - 0.00003) return 0.0;
  // a neighbouring part closer to the camera draws the line instead
  if (n.g > 0.5 && texture2D(idDepth, uv + o).r < myD) return 0.0;
  return 1.0;
}

void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  vec4 me = texture2D(idMap, uv);
  float myD = texture2D(idDepth, uv).r;
  if (me.g < 0.5 || myD > depth + 0.00005) { outputColor = inputColor; return; }
  vec2 t = texelSize * thickness;
  float e = 0.0;
  e = max(e, edgeAt(uv, vec2(t.x, 0.0), me.r, myD));
  e = max(e, edgeAt(uv, vec2(-t.x, 0.0), me.r, myD));
  e = max(e, edgeAt(uv, vec2(0.0, t.y), me.r, myD));
  e = max(e, edgeAt(uv, vec2(0.0, -t.y), me.r, myD));
  e = max(e, 0.6 * edgeAt(uv, vec2(t.x, t.y) * 0.7, me.r, myD));
  e = max(e, 0.6 * edgeAt(uv, vec2(-t.x, -t.y) * 0.7, me.r, myD));
  // ink takes on the local colour (a darker, cooler version of it), never flat black
  vec3 ink = mix(inputColor.rgb * 0.32, inkColor, 0.35);
  outputColor = vec4(mix(inputColor.rgb, ink, e * 0.9), inputColor.a);
}
`;

export class InkEffect extends Effect {
  constructor(idPass: LineIdPass, thickness = 1.2) {
    super('InkEffect', inkFrag, {
      attributes: EffectAttribute.DEPTH,
      uniforms: new Map<string, THREE.Uniform>([
        ['idMap', new THREE.Uniform(idPass.target.texture)],
        ['idDepth', new THREE.Uniform(idPass.target.depthTexture)],
        ['thickness', new THREE.Uniform(thickness)],
        ['inkColor', new THREE.Uniform(new THREE.Color('#2A2238'))],
      ]),
    });
  }
  set thickness(v: number) {
    this.uniforms.get('thickness')!.value = v;
  }
}
