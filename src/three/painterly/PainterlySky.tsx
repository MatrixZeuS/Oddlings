import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { sky } from './timeOfDay';
import { createRng } from '../../utils/random';

/**
 * The painted sky: gradient dome with a soft sun and sphere-pile cumulus clouds
 * ringing both the upper sky and the misty cloud sea below the floating island.
 */
export function PainterlySky({ clouds }: { clouds: number }) {
  return (
    <group>
      <SkyDome />
      <Cumulus count={clouds} />
    </group>
  );
}

function SkyDome() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          top: { value: sky.skyTop },
          mid: { value: sky.skyMid },
          horizon: { value: sky.horizon },
          sunDir: { value: sky.sunDir },
          sunCol: { value: sky.sun },
        },
        vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform vec3 sunDir; uniform vec3 sunCol; varying vec3 vDir;
          float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
          void main(){
            vec3 d = normalize(vDir);
            float h = d.y;
            vec3 c = mix(horizon, mid, smoothstep(-0.02, 0.22, h));
            c = mix(c, top, smoothstep(0.22, 0.75, h));
            // Open sky abyss below the floating island horizon
            vec3 abyss = mix(horizon, mid, 0.42);
            c = mix(c, abyss, smoothstep(0.02, -0.45, h) * 0.72);
            float toward = max(0.0, dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(sunDir.x, 0.0, sunDir.z))));
            // warm wash on the sun side of the horizon
            c = mix(c, mix(horizon, sunCol, 0.55), pow(toward, 6.0) * (1.0 - smoothstep(0.0, 0.35, abs(h))) * 0.55);
            float s = max(0.0, dot(d, sunDir));
            c += sunCol * (pow(s, 600.0) * 1.6 + pow(s, 40.0) * 0.22 + pow(s, 6.0) * 0.06);
            c += (hash(gl_FragCoord.xy) - 0.5) / 255.0; // dithering, no banding
            gl_FragColor = vec4(c, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    [],
  );
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ camera }) => {
    if (ref.current) ref.current.position.copy(camera.position);
  });
  return (
    <mesh ref={ref} material={mat} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[300, 48, 24]} />
    </mesh>
  );
}

const cloudVert = `
attribute vec3 aCenter;
varying vec3 vN;
varying vec3 vSoftN;
varying vec3 vWorld;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  // the whole pile shades as one soft volume: blend each puff's normal toward the pile's centre direction
  vSoftN = normalize(mat3(modelMatrix) * normalize(position - aCenter));
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const cloudFrag = `
uniform vec3 sunDir; uniform vec3 lit; uniform vec3 shade; uniform vec3 under; uniform vec3 haze;
varying vec3 vN; varying vec3 vSoftN; varying vec3 vWorld;
void main(){
  vec3 n = normalize(mix(vN, vSoftN, 0.65));
  float l = dot(n, sunDir);
  float band = smoothstep(-0.05, 0.12, l);
  vec3 c = mix(shade, lit, band);
  // warm underside, white tops
  c = mix(c, under, smoothstep(0.1, -0.6, n.y) * 0.75);
  c = mix(c, vec3(1.0), smoothstep(0.55, 0.95, n.y) * band * 0.35);
  // aerial perspective toward the horizon
  float dist = length(vWorld.xz - cameraPosition.xz);
  c = mix(c, haze, smoothstep(120.0, 260.0, dist) * 0.45);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function Cumulus({ count }: { count: number }) {
  const { geometry, material } = useMemo(() => {
    const rng = createRng(909);
    const pieces: THREE.BufferGeometry[] = [];
    const total = Math.max(6, count * 2);
    for (let i = 0; i < total; i++) {
      const lowerBand = i % 2 === 1;
      const ang = (i / total) * Math.PI * 2 + rng() * 0.4;
      const dist = lowerBand ? 85 + rng() * 65 : 135 + rng() * 65;
      const cx = Math.cos(ang) * dist;
      const cz = Math.sin(ang) * dist;
      const cy = lowerBand ? -12 - rng() * 14 : 34 + rng() * 22;
      const size = (lowerBand ? 8 : 9) + rng() * 8;
      const puffs = 7 + Math.floor(rng() * 7);
      const center = new THREE.Vector3(cx, cy - size * 0.2, cz);
      for (let k = 0; k < puffs; k++) {
        const g = new THREE.IcosahedronGeometry(1, 3);
        const r = size * (0.45 + rng() * 0.5) * (k === 0 ? 1.3 : 1);
        const ox = (rng() - 0.5) * size * 2.4;
        const oz = (rng() - 0.5) * size * 1.2;
        const oy = Math.max(0, (1 - Math.abs(ox) / (size * 1.4))) * size * 0.7 * rng();
        g.scale(r, r * 0.82, r);
        g.translate(cx + ox, cy + oy, cz + oz);
        // flat-ish bottoms, as cumulus have
        const pos = g.getAttribute('position') as THREE.BufferAttribute;
        for (let v = 0; v < pos.count; v++) if (pos.getY(v) < cy - size * 0.25) pos.setY(v, cy - size * 0.25 + (pos.getY(v) - (cy - size * 0.25)) * 0.25);
        g.computeVertexNormals();
        const centers = new Float32Array(pos.count * 3);
        for (let v = 0; v < pos.count; v++) centers.set([center.x, center.y, center.z], v * 3);
        g.setAttribute('aCenter', new THREE.BufferAttribute(centers, 3));
        g.deleteAttribute('uv');
        pieces.push(g);
      }
    }
    const geometry = mergeGeometries(pieces)!;
    const material = new THREE.ShaderMaterial({
      vertexShader: cloudVert,
      fragmentShader: cloudFrag,
      fog: false,
      uniforms: { sunDir: { value: sky.sunDir }, lit: { value: sky.cloudLit }, shade: { value: sky.cloudShade }, under: { value: sky.cloudUnder }, haze: { value: sky.haze } },
    });
    return { geometry, material };
  }, [count]);
  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ camera, clock }) => {
    if (!ref.current) return;
    // clouds drift very slowly and stay around the player
    ref.current.position.set(camera.position.x * 0.9, 0, camera.position.z * 0.9);
    ref.current.rotation.y = clock.elapsedTime * 0.0015;
  });
  return <mesh ref={ref} geometry={geometry} material={material} renderOrder={-5} frustumCulled={false} />;
}
