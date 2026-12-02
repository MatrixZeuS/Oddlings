import * as THREE from 'three';
import type { Genome } from '../../types/genetics';
import type { BehaviorState } from '../../types/creature';
import { creatureCoatTextures, emoteTexture, softDotTexture, type EmoteIcon } from '../materials/textures';
import { mixHex } from '../../utils/color';
import { BODY_TYPES } from '../../data/creatureTypes';

/** Profile shapes per body type: radius as a function of height fraction t (0 bottom → 1 top). */
const PROFILES: Record<Genome['body'], { H: number; R: number; a: number; bulge: number; top: number }> = {
  bean: { H: 0.62, R: 0.3, a: 0.6, bulge: 0.12, top: 1 },
  puff: { H: 0.5, R: 0.36, a: 0.5, bulge: 0.04, top: 1 },
  drop: { H: 0.7, R: 0.3, a: 0.62, bulge: 0.5, top: 1.55 },
  pear: { H: 0.6, R: 0.34, a: 0.58, bulge: 0.42, top: 1.1 },
  long: { H: 0.86, R: 0.22, a: 0.55, bulge: -0.1, top: 1 },
};

function profileRadius(p: (typeof PROFILES)[keyof typeof PROFILES], t: number): number {
  const s = Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
  const exp = t > 0.5 ? p.a * p.top : p.a;
  return p.R * Math.pow(s, exp) * (1 + p.bulge * (0.5 - t));
}

const geoCache = new Map<string, THREE.BufferGeometry>();
function cachedGeo(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = geoCache.get(key);
  if (!g) {
    g = make();
    geoCache.set(key, g);
  }
  return g;
}

function bodyGeometry(body: Genome['body']): THREE.BufferGeometry {
  return cachedGeo(`body:${body}`, () => {
    const p = PROFILES[body];
    const pts: THREE.Vector2[] = [];
    const N = 28;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      // flatten the very bottom a little so it sits on the ground
      const r = Math.max(i === 0 || i === N ? 0.0001 : 0.002, profileRadius(p, t) * (t < 0.08 ? 0.75 + t * 3 : 1));
      pts.push(new THREE.Vector2(r, t * p.H));
    }
    const g = new THREE.LatheGeometry(pts, 40);
    // rotate so u=0 (phi=0) faces +z: lathe puts phi=0 at +z already (x = r sin phi, z = r cos phi)
    g.computeVertexNormals();
    return g;
  });
}

const SPHERE = () => cachedGeo('sphere', () => new THREE.SphereGeometry(1, 24, 16));
const SPHERE_LO = () => cachedGeo('sphere_lo', () => new THREE.SphereGeometry(1, 12, 8));

export interface CreatureRig {
  root: THREE.Group;
  body: THREE.Group;
  bodyMesh: THREE.Mesh;
  eyes: THREE.Group[];
  mouth: THREE.Mesh;
  mouthOpen: THREE.Mesh;
  feet: THREE.Mesh[];
  arms: THREE.Mesh[];
  ears: THREE.Object3D[];
  tails: THREE.Object3D[];
  wings: THREE.Object3D[];
  floaters: THREE.Object3D[];
  sprout: THREE.Object3D | null;
  emote: THREE.Sprite;
  shadow: THREE.Mesh;
  height: number;
  gait: 'hop' | 'waddle' | 'glide' | 'scurry';
  isLong: boolean;
  materials: THREE.Material[];
  /** animation memory */
  bodyYaw: number;
  currentEmote: string | null;
  emoteScale: number;
  blink: number;
  blinkTimer: number;
}

let shadowTex: THREE.Texture | null = null;
function shadowTexture(): THREE.Texture {
  if (shadowTex) return shadowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(30,35,30,0.45)');
  g.addColorStop(1, 'rgba(30,35,30,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  shadowTex = new THREE.CanvasTexture(c);
  return shadowTex;
}

/** Build a creature mesh hierarchy purely from its genome. */
export function buildCreature(g: Genome, opts: { castShadow?: boolean } = {}): CreatureRig {
  const p = PROFILES[g.body];
  const isLong = g.body === 'long';
  const mats: THREE.Material[] = [];
  const { map, emissiveMap } = creatureCoatTextures(g);
  const shimmer = g.special.includes('shimmer');
  const crystal = g.special.includes('crystal_sheen');
  const coat = new THREE.MeshPhysicalMaterial({
    map,
    roughness: crystal ? 0.35 : 0.62,
    sheen: 1,
    sheenColor: new THREE.Color(mixHex(g.mainColor, '#FFFFFF', 0.6)),
    sheenRoughness: 0.55,
    clearcoat: crystal ? 0.6 : 0.05,
    clearcoatRoughness: 0.4,
    iridescence: shimmer ? 0.9 : 0,
    iridescenceIOR: 1.6,
    emissive: emissiveMap ? new THREE.Color(g.pattern === 'sunburst' ? '#FFB347' : mixHex(g.secondaryColor, '#C9B6F2', 0.4)) : new THREE.Color(g.special.includes('sunkissed') ? '#3a2200' : '#000000'),
    emissiveMap: emissiveMap ?? null,
    emissiveIntensity: emissiveMap ? 0.9 : 0.25,
  });
  const accent = new THREE.MeshStandardMaterial({ color: g.secondaryColor, roughness: 0.6 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2B2D35', roughness: 0.4 });
  const white = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.15 });
  const highlight = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  const blush = new THREE.MeshBasicMaterial({ color: '#F29C9C', transparent: true, opacity: 0.5, depthWrite: false });
  const hornMat = new THREE.MeshPhysicalMaterial({
    color: g.horn === 'crystal' ? mixHex(g.secondaryColor, '#9FF5FF', 0.55) : g.horn === 'antler' ? '#A3826C' : mixHex(g.secondaryColor, '#F6F1E8', 0.5),
    roughness: g.horn === 'crystal' ? 0.05 : 0.5,
    transmission: g.horn === 'crystal' ? 0.5 : 0,
    thickness: 0.2,
    emissive: g.horn === 'crystal' ? new THREE.Color('#2a8b95') : new THREE.Color('#000'),
    emissiveIntensity: 0.6,
  });
  const leafMat = new THREE.MeshStandardMaterial({ color: mixHex('#7FBF7F', g.secondaryColor, 0.25), roughness: 0.6, side: THREE.DoubleSide });
  mats.push(coat, accent, dark, white, highlight, blush, hornMat, leafMat);

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const bodyMesh = new THREE.Mesh(bodyGeometry(g.body), coat);
  bodyMesh.castShadow = opts.castShadow ?? true;
  bodyMesh.receiveShadow = false;
  // Orientation helpers: everything is authored for an upright body facing +z.
  // For the long body, the lathe axis is rotated to lie along z, and features are placed on the front cap.
  const holder = new THREE.Group();
  body.add(holder);
  let H = p.H;
  if (isLong) {
    bodyMesh.rotation.x = Math.PI / 2;
    bodyMesh.position.set(0, p.R * 0.95, -p.H / 2);
    H = p.R * 2;
  }
  holder.add(bodyMesh);

  // ── face ─────────────────────────────────────────
  const faceY = isLong ? p.R * 1.15 : H * 0.6;
  const faceR = isLong ? 0 : profileRadius(p, 0.6);
  const faceZ = isLong ? p.H / 2 - 0.05 : faceR * 0.92;
  const eyeSize = (isLong ? 0.065 : 0.072) * (p.R / 0.3) ** 0.4;
  const eyes: THREE.Group[] = [];
  const eyeColors = [g.eyeColor, g.eyeColor2 ?? g.eyeColor];
  [-1, 1].forEach((side, i) => {
    const eye = new THREE.Group();
    const ang = side * (isLong ? 0.5 : 0.42);
    const ex = isLong ? side * p.R * 0.42 : Math.sin(ang) * faceR * 0.96;
    const ez = isLong ? faceZ : Math.cos(ang) * faceR * 0.9;
    eye.position.set(ex, faceY, ez);
    eye.rotation.y = ang * 0.8;
    const sclera = new THREE.Mesh(SPHERE(), white);
    sclera.scale.set(eyeSize, eyeSize * 1.12, eyeSize * 0.55);
    const irisMat = new THREE.MeshStandardMaterial({ color: eyeColors[i], roughness: 0.25 });
    mats.push(irisMat);
    const iris = new THREE.Mesh(SPHERE(), irisMat);
    iris.scale.set(eyeSize * 0.78, eyeSize * 0.9, eyeSize * 0.4);
    iris.position.z = eyeSize * 0.22;
    const pupil = new THREE.Mesh(SPHERE_LO(), dark);
    pupil.scale.set(eyeSize * 0.42, eyeSize * 0.5, eyeSize * 0.3);
    pupil.position.z = eyeSize * 0.36;
    const hl = new THREE.Mesh(SPHERE_LO(), highlight);
    hl.scale.setScalar(eyeSize * 0.22);
    hl.position.set(eyeSize * 0.25, eyeSize * 0.3, eyeSize * 0.5);
    const hl2 = new THREE.Mesh(SPHERE_LO(), highlight);
    hl2.scale.setScalar(eyeSize * 0.1);
    hl2.position.set(-eyeSize * 0.22, -eyeSize * 0.25, eyeSize * 0.48);
    eye.add(sclera, iris, pupil, hl, hl2);
    holder.add(eye);
    eyes.push(eye);
    const cheek = new THREE.Mesh(SPHERE_LO(), blush);
    cheek.scale.set(eyeSize * 0.75, eyeSize * 0.4, eyeSize * 0.2);
    cheek.position.set(ex * 1.25, faceY - eyeSize * 1.35, ez * 0.97);
    cheek.rotation.y = ang;
    holder.add(cheek);
  });
  const mouth = new THREE.Mesh(cachedGeo('mouth', () => new THREE.TorusGeometry(0.026, 0.0075, 6, 14, Math.PI)), dark);
  mouth.position.set(0, faceY - eyeSize * 1.45, isLong ? faceZ + 0.01 : faceR * 0.95);
  mouth.rotation.z = Math.PI;
  holder.add(mouth);
  const mouthOpen = new THREE.Mesh(SPHERE_LO(), dark);
  mouthOpen.scale.set(0.026, 0.03, 0.012);
  mouthOpen.position.copy(mouth.position);
  mouthOpen.visible = false;
  holder.add(mouthOpen);

  // ── limbs ─────────────────────────────────────────
  const feet: THREE.Mesh[] = [];
  const footMat = new THREE.MeshStandardMaterial({ color: mixHex(g.mainColor, '#30323A', 0.12), roughness: 0.7 });
  mats.push(footMat);
  const footPositions: [number, number][] = isLong ? [[-0.12, 0.2], [0.12, 0.2], [-0.12, -0.2], [0.12, -0.2]] : [[-0.11, 0.1], [0.11, 0.1]];
  for (const [fx, fz] of footPositions) {
    const f = new THREE.Mesh(SPHERE_LO(), footMat);
    f.scale.set(0.065, 0.04, 0.085);
    f.position.set(fx * (p.R / 0.3), 0.03, fz);
    f.castShadow = true;
    holder.add(f);
    feet.push(f);
  }
  const arms: THREE.Mesh[] = [];
  if (!isLong) {
    for (const side of [-1, 1]) {
      const r = profileRadius(p, 0.36);
      const arm = new THREE.Mesh(SPHERE_LO(), coat);
      arm.scale.set(0.045, 0.075, 0.045);
      arm.position.set(side * r * 0.98, H * 0.34, 0.04);
      arm.rotation.z = side * 0.5;
      holder.add(arm);
      arms.push(arm);
    }
  }

  // ── ears / horns ─────────────────────────────────
  const headTopY = isLong ? p.R * 1.7 : H * 0.86;
  const headTopR = isLong ? p.R * 0.55 : profileRadius(p, 0.86);
  const headZ = isLong ? p.H / 2 - 0.12 : 0;
  const ears: THREE.Object3D[] = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * headTopR * 0.72, headTopY, headZ);
    pivot.rotation.z = -side * 0.35;
    let made = true;
    switch (g.ear) {
      case 'round': {
        const e = new THREE.Mesh(SPHERE(), coat);
        e.scale.set(0.085, 0.085, 0.045);
        e.position.y = 0.06;
        const inner = new THREE.Mesh(SPHERE_LO(), accent);
        inner.scale.set(0.05, 0.05, 0.02);
        inner.position.set(0, 0.06, 0.03);
        pivot.add(e, inner);
        break;
      }
      case 'pointed': {
        const e = new THREE.Mesh(cachedGeo('cone', () => new THREE.ConeGeometry(1, 1, 16)), coat);
        e.scale.set(0.07, 0.2, 0.05);
        e.position.y = 0.09;
        const inner = new THREE.Mesh(cachedGeo('cone', () => new THREE.ConeGeometry(1, 1, 16)), accent);
        inner.scale.set(0.04, 0.13, 0.02);
        inner.position.set(0, 0.075, 0.03);
        pivot.add(e, inner);
        break;
      }
      case 'leaf': {
        const shape = new THREE.Shape();
        shape.moveTo(0, 0);
        shape.quadraticCurveTo(0.09, 0.11, 0, 0.26);
        shape.quadraticCurveTo(-0.09, 0.11, 0, 0);
        const e = new THREE.Mesh(cachedGeo('leafear', () => new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 })), leafMat);
        e.rotation.z = -side * 0.4;
        e.position.z = -0.01;
        pivot.add(e);
        break;
      }
      case 'floppy': {
        const e = new THREE.Mesh(SPHERE(), coat);
        e.scale.set(0.06, 0.15, 0.035);
        e.position.set(side * 0.06, -0.07, 0);
        e.rotation.z = side * 0.9;
        pivot.add(e);
        pivot.rotation.z = -side * 0.1;
        break;
      }
      case 'feather': {
        for (let k = 0; k < 3; k++) {
          const f = new THREE.Mesh(SPHERE_LO(), accent);
          f.scale.set(0.025, 0.11 - k * 0.02, 0.012);
          f.position.set(side * k * 0.025, 0.08, -k * 0.01);
          f.rotation.z = -side * (0.2 + k * 0.3);
          pivot.add(f);
        }
        break;
      }
      default:
        made = false;
    }
    if (made) {
      holder.add(pivot);
      ears.push(pivot);
    }
  }
  if (g.horn !== 'none') {
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(side * headTopR * 0.38, headTopY + 0.02, headZ + 0.03);
      switch (g.horn) {
        case 'nub': {
          const h = new THREE.Mesh(SPHERE_LO(), hornMat);
          h.scale.set(0.035, 0.05, 0.035);
          h.position.y = 0.02;
          pivot.add(h);
          break;
        }
        case 'curved': {
          const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(side * 0.04, 0.07, -0.01), new THREE.Vector3(side * 0.1, 0.1, -0.03), new THREE.Vector3(side * 0.13, 0.06, -0.02)]);
          const h = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.018, 8), hornMat);
          pivot.add(h);
          break;
        }
        case 'crystal': {
          for (let k = 0; k < 2; k++) {
            const h = new THREE.Mesh(cachedGeo('octa', () => new THREE.OctahedronGeometry(1, 0)), hornMat);
            h.scale.set(0.03, 0.09 - k * 0.03, 0.03);
            h.position.set(side * k * 0.03, 0.07 - k * 0.03, -k * 0.02);
            h.rotation.z = -side * (0.15 + k * 0.4);
            pivot.add(h);
          }
          break;
        }
        case 'antler': {
          const mk = (a: THREE.Vector3, b: THREE.Vector3) => {
            const len = a.distanceTo(b);
            const m = new THREE.Mesh(cachedGeo('twig', () => new THREE.CylinderGeometry(0.6, 1, 1, 6)), hornMat);
            m.scale.set(0.012, len, 0.012);
            m.position.copy(a).add(b).multiplyScalar(0.5);
            m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
            pivot.add(m);
          };
          mk(new THREE.Vector3(0, 0, 0), new THREE.Vector3(side * 0.03, 0.13, 0));
          mk(new THREE.Vector3(side * 0.015, 0.06, 0), new THREE.Vector3(side * 0.07, 0.1, 0));
          mk(new THREE.Vector3(side * 0.025, 0.1, 0), new THREE.Vector3(-side * 0.01, 0.15, 0.02));
          break;
        }
      }
      holder.add(pivot);
    }
  }

  // ── tail(s) ─────────────────────────────────────
  const tails: THREE.Object3D[] = [];
  const tailCount = g.special.includes('twin_tail') ? 2 : g.tail === 'none' ? 0 : 1;
  for (let k = 0; k < tailCount; k++) {
    const pivot = new THREE.Group();
    const backZ = isLong ? -p.H / 2 + 0.04 : -profileRadius(p, 0.25) * 0.92;
    pivot.position.set(tailCount > 1 ? (k ? 0.05 : -0.05) : 0, isLong ? p.R * 0.9 : H * 0.22, backZ);
    pivot.rotation.y = tailCount > 1 ? (k ? 0.35 : -0.35) : 0;
    switch (g.tail) {
      case 'nub': {
        const t = new THREE.Mesh(SPHERE_LO(), coat);
        t.scale.setScalar(0.05);
        t.position.z = -0.02;
        pivot.add(t);
        break;
      }
      case 'curly': {
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i <= 20; i++) {
          const a = i * 0.45;
          const r = 0.06 * (1 - i / 26);
          pts.push(new THREE.Vector3(0, 0.02 + Math.sin(a) * r + i * 0.004, -0.02 - i * 0.006 - Math.cos(a) * r + r));
        }
        const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.016, 8), coat);
        pivot.add(t);
        break;
      }
      case 'fluffy': {
        const t = new THREE.Mesh(SPHERE(), accent);
        t.scale.set(0.09, 0.1, 0.09);
        t.position.set(0, 0.05, -0.06);
        const t2 = new THREE.Mesh(SPHERE_LO(), accent);
        t2.scale.setScalar(0.06);
        t2.position.set(0, 0.12, -0.1);
        pivot.add(t, t2);
        break;
      }
      case 'leaf': {
        const shape = new THREE.Shape();
        shape.moveTo(0, 0);
        shape.quadraticCurveTo(0.08, 0.1, 0, 0.24);
        shape.quadraticCurveTo(-0.08, 0.1, 0, 0);
        const t = new THREE.Mesh(cachedGeo('leaftail', () => new THREE.ShapeGeometry(shape)), leafMat);
        t.rotation.x = -2.2;
        pivot.add(t);
        break;
      }
      case 'wisp': {
        const wispMat = new THREE.MeshStandardMaterial({ color: mixHex(g.secondaryColor, '#FFFFFF', 0.4), transparent: true, opacity: 0.85, emissive: new THREE.Color(g.secondaryColor), emissiveIntensity: 0.25 });
        mats.push(wispMat);
        for (let i = 0; i < 4; i++) {
          const s = new THREE.Mesh(SPHERE_LO(), wispMat);
          s.scale.setScalar(0.045 - i * 0.009);
          s.position.set(0, 0.04 + i * 0.035, -0.03 - i * 0.04);
          pivot.add(s);
        }
        break;
      }
      default:
        break;
    }
    holder.add(pivot);
    tails.push(pivot);
  }

  // ── wings ───────────────────────────────────────
  const wings: THREE.Object3D[] = [];
  if (g.wing !== 'none') {
    const wingMat = new THREE.MeshStandardMaterial({
      color: g.wing === 'petal' ? mixHex(g.secondaryColor, '#F0B9C8', 0.4) : mixHex(g.secondaryColor, '#FFFFFF', 0.5),
      roughness: 0.6, side: THREE.DoubleSide, transparent: g.wing === 'petal', opacity: 0.92,
    });
    mats.push(wingMat);
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      const r = isLong ? p.R : profileRadius(p, 0.55);
      pivot.position.set(side * r * 0.6, isLong ? p.R * 1.6 : H * 0.55, isLong ? 0 : -r * 0.6);
      const count = g.wing === 'tiny' ? 1 : 3;
      for (let k = 0; k < count; k++) {
        const w = new THREE.Mesh(SPHERE_LO(), wingMat);
        const len = g.wing === 'tiny' ? 0.09 : 0.15 - k * 0.025;
        w.scale.set(len, 0.05, 0.012);
        w.position.set(side * len * 0.8, -k * 0.035, -k * 0.01);
        w.rotation.z = side * (0.35 - k * 0.3);
        pivot.add(w);
      }
      pivot.rotation.y = side * 0.5;
      holder.add(pivot);
      wings.push(pivot);
    }
  }

  // ── specials ────────────────────────────────────
  let sprout: THREE.Object3D | null = null;
  if (g.special.includes('sprout')) {
    sprout = new THREE.Group();
    sprout.position.set(0, isLong ? p.R * 2 : H * 0.98, headZ);
    const stem = new THREE.Mesh(cachedGeo('stem', () => new THREE.CylinderGeometry(0.006, 0.008, 0.09, 6)), leafMat);
    stem.position.y = 0.045;
    sprout.add(stem);
    for (const side of [-1, 1]) {
      const leaf = new THREE.Mesh(SPHERE_LO(), leafMat);
      leaf.scale.set(0.045, 0.012, 0.025);
      leaf.position.set(side * 0.035, 0.09, 0);
      leaf.rotation.z = side * 0.4;
      sprout.add(leaf);
    }
    holder.add(sprout);
  }
  const floaters: THREE.Object3D[] = [];
  if (g.special.includes('floaty')) {
    const cloudMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.9, transparent: true, opacity: 0.9 });
    mats.push(cloudMat);
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Group();
      for (let k = 0; k < 3; k++) {
        const s = new THREE.Mesh(SPHERE_LO(), cloudMat);
        s.scale.setScalar(0.03 + k * 0.006);
        s.position.x = (k - 1) * 0.03;
        c.add(s);
      }
      floaters.push(c);
      root.add(c);
    }
  }

  // emote bubble
  const emoteMat = new THREE.SpriteMaterial({ map: emoteTexture('heart'), transparent: true, depthWrite: false, depthTest: false });
  mats.push(emoteMat);
  const emote = new THREE.Sprite(emoteMat);
  emote.scale.setScalar(0.0001);
  emote.position.set(0, H + 0.32, 0);
  emote.renderOrder = 10;
  root.add(emote);

  // soft blob shadow (helps grounding even where shadow maps are off)
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false });
  mats.push(shadowMat);
  const shadow = new THREE.Mesh(cachedGeo('shadowplane', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), shadowMat);
  shadow.scale.set(p.R * 2.6, 1, (isLong ? p.H : p.R) * 2.4);
  shadow.position.y = 0.01;
  root.add(shadow);

  if (g.special.includes('glow') || g.pattern === 'glowmarks' || g.pattern === 'starfreckles') {
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDotTexture(), color: mixHex(g.secondaryColor, '#C9B6F2', 0.5), transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
    mats.push(halo.material);
    halo.scale.setScalar(H * 2.2);
    halo.position.y = H * 0.5;
    body.add(halo);
  }

  const scale = g.size;
  body.scale.setScalar(scale);
  return {
    root, body, bodyMesh, eyes, mouth, mouthOpen, feet, arms, ears, tails, wings, floaters, sprout, emote, shadow,
    height: (isLong ? p.R * 2 : p.H) * scale, gait: BODY_TYPES[g.body].gait, isLong, materials: mats,
    bodyYaw: 0, currentEmote: null, emoteScale: 0, blink: 0, blinkTimer: 2 + Math.random() * 3,
  };
}

export function disposeCreature(rig: CreatureRig): void {
  for (const m of rig.materials) m.dispose();
  rig.root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry && !isCached(mesh.geometry)) mesh.geometry.dispose();
  });
}

function isCached(g: THREE.BufferGeometry): boolean {
  for (const v of geoCache.values()) if (v === g) return true;
  return false;
}

export interface AnimParams {
  t: number;
  dt: number;
  moving: boolean;
  speed: number;
  walkPhase: number;
  state: BehaviorState;
  jump: number;
  /** desired head/body yaw offset toward something interesting (-1..1 rad) */
  lookYaw: number;
  emote: EmoteIcon | null;
  /** 0..1 squash for landing etc. */
  excitement?: number;
  talking?: boolean;
}

/** Procedural animation: breathing, gait, ear/tail physics, blinking, expressions, emotes. */
export function animateCreature(rig: CreatureRig, a: AnimParams): void {
  const { t, dt } = a;
  const sleeping = a.state === 'sleeping';
  const eating = a.state === 'eating';
  const investigating = a.state === 'investigating' || a.state === 'curious';
  const playing = a.state === 'playing';
  const happy = playing || a.state === 'socializing' || a.emote === 'heart' || a.emote === 'note';
  const ph = a.walkPhase;
  const moveAmt = a.moving ? Math.min(1, a.speed / 2.5) : 0;

  // body bob / gait
  let bob = 0;
  let squash = 1;
  let tilt = 0;
  let roll = 0;
  if (a.moving) {
    switch (rig.gait) {
      case 'hop':
        bob = Math.abs(Math.sin(ph)) * 0.11 * moveAmt;
        squash = 1 + (Math.abs(Math.sin(ph)) - 0.5) * 0.12 * moveAmt;
        break;
      case 'glide':
        bob = Math.sin(ph * 2) * 0.015;
        roll = Math.sin(ph) * 0.12 * moveAmt;
        break;
      case 'scurry':
        bob = Math.abs(Math.sin(ph * 1.5)) * 0.025;
        break;
      default:
        bob = Math.abs(Math.sin(ph)) * 0.045 * moveAmt;
        roll = Math.sin(ph) * 0.09 * moveAmt;
    }
    tilt = 0.08 * moveAmt;
  } else {
    const breath = Math.sin(t * (sleeping ? 1.4 : 2.2));
    squash = 1 + breath * (sleeping ? 0.04 : 0.02);
  }
  if (sleeping) {
    squash *= 0.9;
    roll = 0.18;
  }
  if (eating) tilt = 0.25 + Math.max(0, Math.sin(t * 9)) * 0.18;
  if (investigating) {
    tilt = 0.15;
    roll = Math.sin(t * 1.3) * 0.18;
  }
  if (playing && !a.moving) bob = Math.abs(Math.sin(t * 7)) * 0.08;
  if (a.state === 'socializing') roll = Math.sin(t * 2.5) * 0.08;
  const jumpY = a.jump > 0 ? Math.sin(Math.min(1, a.jump) * Math.PI) * 0.22 : 0;

  rig.body.position.y = bob + jumpY;
  rig.body.scale.y = rig.body.scale.x * squash;
  rig.body.scale.z = rig.body.scale.x * (2 - squash) * 0.5 + rig.body.scale.x * 0.5;
  rig.body.rotation.x = THREE.MathUtils.lerp(rig.body.rotation.x, tilt, Math.min(1, dt * 8));
  rig.body.rotation.z = THREE.MathUtils.lerp(rig.body.rotation.z, roll, Math.min(1, dt * 8));
  rig.bodyYaw = THREE.MathUtils.lerp(rig.bodyYaw, THREE.MathUtils.clamp(a.lookYaw, -0.7, 0.7), Math.min(1, dt * 4));
  rig.body.rotation.y = rig.bodyYaw;

  // feet
  rig.feet.forEach((f, i) => {
    const s = i % 2 === 0 ? 1 : -1;
    const step = a.moving ? Math.sin(ph + (i > 1 ? Math.PI / 2 : 0)) * s : 0;
    f.position.y = 0.03 + Math.max(0, step) * 0.05;
    f.rotation.x = step * 0.4;
    f.position.z = (f.userData.baseZ ??= f.position.z) + step * 0.05;
  });
  rig.arms.forEach((arm, i) => {
    const s = i === 0 ? -1 : 1;
    const wave = happy && !a.moving ? Math.sin(t * 10) * 0.5 : a.moving ? Math.sin(ph) * 0.4 * s : Math.sin(t * 1.5) * 0.05;
    arm.rotation.z = s * 0.5 + wave * s;
    arm.rotation.x = a.moving ? Math.sin(ph) * 0.5 * s : 0;
  });

  // ears & tail
  rig.ears.forEach((e, i) => {
    const s = i === 0 ? -1 : 1;
    e.rotation.x = (a.moving ? Math.sin(ph * 1.0 + 0.6) * 0.18 : Math.sin(t * 1.7 + i) * 0.05) + (sleeping ? 0.35 : 0);
    e.rotation.z = (e.userData.baseZ ??= e.rotation.z) + (investigating ? s * -0.15 : 0) + (happy ? Math.sin(t * 8) * 0.08 : 0);
  });
  rig.tails.forEach((tl, i) => {
    const wag = happy ? 9 : a.moving ? 6 : 1.6;
    tl.rotation.y = (tl.userData.baseY ??= tl.rotation.y) + Math.sin(t * wag + i) * (happy ? 0.5 : a.moving ? 0.3 : 0.12);
    tl.rotation.x = sleeping ? 0.3 : 0;
  });
  rig.wings.forEach((w, i) => {
    const s = i === 0 ? -1 : 1;
    const flap = a.jump > 0 || playing ? Math.sin(t * 22) * 0.6 : a.moving ? Math.sin(t * 9) * 0.15 : Math.sin(t * 1.5) * 0.05;
    w.rotation.z = s * flap;
  });
  rig.floaters.forEach((f, i) => {
    const ang = t * 0.7 + (i / rig.floaters.length) * Math.PI * 2;
    f.position.set(Math.cos(ang) * 0.38, rig.height * (0.7 + 0.12 * Math.sin(t * 1.3 + i)), Math.sin(ang) * 0.38);
  });
  if (rig.sprout) rig.sprout.rotation.z = Math.sin(t * 2.3) * 0.15 + (a.moving ? Math.sin(ph) * 0.2 : 0);

  // eyes: blink, sleep, happy squint
  rig.blinkTimer -= dt;
  if (rig.blinkTimer <= 0) {
    rig.blink = 1;
    rig.blinkTimer = 2 + Math.random() * 4;
  }
  rig.blink = Math.max(0, rig.blink - dt * 7);
  let openY = 1 - Math.sin(rig.blink * Math.PI) * 0.92;
  if (sleeping) openY = 0.08;
  else if (happy) openY = Math.min(openY, 0.55);
  else if (a.emote === 'exclaim') openY = 1.25;
  for (const e of rig.eyes) e.scale.y = THREE.MathUtils.lerp(e.scale.y, openY, Math.min(1, dt * 18));
  const talking = !!a.talking || a.emote === 'exclaim' || eating;
  rig.mouthOpen.visible = talking && Math.sin(t * 14) > -0.2;
  rig.mouth.visible = !rig.mouthOpen.visible;

  // emote bubble
  const want = a.emote;
  if (want && want !== rig.currentEmote) {
    (rig.emote.material as THREE.SpriteMaterial).map = emoteTexture(want);
    (rig.emote.material as THREE.SpriteMaterial).needsUpdate = true;
    rig.currentEmote = want;
    rig.emoteScale = 0;
  }
  const target = want ? 0.34 : 0;
  rig.emoteScale = THREE.MathUtils.lerp(rig.emoteScale, target, Math.min(1, dt * (want ? 10 : 6)));
  if (!want && rig.emoteScale < 0.01) rig.currentEmote = null;
  const pop = want ? 1 + Math.sin(t * 6) * 0.05 : 1;
  rig.emote.scale.setScalar(Math.max(0.0001, rig.emoteScale * pop));
  rig.emote.position.y = rig.height + 0.32 + Math.sin(t * 2) * 0.02 + jumpY;
}
