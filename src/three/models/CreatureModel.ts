import * as THREE from 'three';
import type { Genome } from '../../types/genetics';
import type { BehaviorState } from '../../types/creature';
import { emoteTexture, softDotTexture, type EmoteIcon } from '../materials/textures';
import { coatBumpMap, coatTexture } from '../materials/creatureTextures';
import { markInk } from '../painterly/ink';
import { mixHex } from '../../utils/color';
import { BODY_TYPES } from '../../data/creatureTypes';

const geoCache = new Map<string, THREE.BufferGeometry>();
function cachedGeo(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = geoCache.get(key);
  if (!g) {
    g = make();
    geoCache.set(key, g);
  }
  return g;
}

const SPHERE = () => cachedGeo('sphere', () => new THREE.SphereGeometry(1, 36, 26));
const SPHERE_LO = () => cachedGeo('sphere_lo', () => new THREE.SphereGeometry(1, 14, 10));
const CONE = () => cachedGeo('cone', () => new THREE.ConeGeometry(1, 1, 18, 1));
const LEG = () => cachedGeo('leg', () => new THREE.CapsuleGeometry(1, 1.4, 6, 12));

/**
 * Sculpted LatheGeometry matching SphereGeometry UV layout:
 * phiStart = -PI/2 ensures u = 0.25 faces +Z (front) and u = 0.75 faces -Z (back).
 */
function sculptedLathe(key: string, profile: [number, number][], segs = 32): THREE.BufferGeometry {
  return cachedGeo(key, () => {
    const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
    const g = new THREE.LatheGeometry(pts, segs, -Math.PI / 2, Math.PI * 2);
    g.computeVertexNormals();
    return g;
  });
}

function bodyLathe(kind: Genome['body']): THREE.BufferGeometry {
  switch (kind) {
    case 'drop':
      // Plump pear-chick silhouette with soft base & rounded crown
      return sculptedLathe('lathe_body_drop', [
        [0.0, -0.96],
        [0.62, -0.88],
        [0.98, -0.52],
        [1.04, -0.1],
        [0.95, 0.34],
        [0.74, 0.74],
        [0.36, 0.96],
        [0.0, 1.02],
      ]);
    case 'pear':
      // Wide cozy haunches tapering smoothly toward shoulders
      return sculptedLathe('lathe_body_pear', [
        [0.0, -0.96],
        [0.72, -0.84],
        [1.06, -0.45],
        [1.02, 0.0],
        [0.86, 0.45],
        [0.64, 0.8],
        [0.3, 0.96],
        [0.0, 1.0],
      ]);
    case 'puff':
      // Plush cloud-like bean body
      return sculptedLathe('lathe_body_puff', [
        [0.0, -0.94],
        [0.68, -0.84],
        [1.02, -0.4],
        [1.05, 0.12],
        [0.92, 0.58],
        [0.58, 0.88],
        [0.0, 0.98],
      ]);
    case 'long':
      // Slender ferret/otter torso
      return sculptedLathe('lathe_body_long', [
        [0.0, -0.98],
        [0.54, -0.86],
        [0.92, -0.48],
        [0.98, 0.0],
        [0.92, 0.48],
        [0.62, 0.84],
        [0.0, 0.98],
      ]);
    default:
      // Bean: balanced soft pear-bean with slightly fuller belly
      return sculptedLathe('lathe_body_bean', [
        [0.0, -0.96],
        [0.64, -0.85],
        [0.99, -0.42],
        [1.02, 0.08],
        [0.88, 0.54],
        [0.58, 0.86],
        [0.0, 0.98],
      ]);
  }
}

function headLathe(): THREE.BufferGeometry {
  // Sculpted head: fuller lower cheeks, gentle forehead taper
  return sculptedLathe('lathe_head_v2', [
    [0.0, -0.94],
    [0.66, -0.82],
    [1.01, -0.36],
    [1.04, 0.04],
    [0.94, 0.48],
    [0.68, 0.82],
    [0.32, 0.96],
    [0.0, 1.0],
  ]);
}

function batWingGeometry(side: -1 | 1): THREE.BufferGeometry {
  return cachedGeo(`batwing_${side}`, () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(side * 0.12, 0.11, side * 0.24, 0.08);
    s.quadraticCurveTo(side * 0.2, -0.02, side * 0.16, -0.08);
    s.quadraticCurveTo(side * 0.12, -0.02, side * 0.09, -0.1);
    s.quadraticCurveTo(side * 0.05, -0.03, 0, -0.08);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
    });
    g.computeVertexNormals();
    return g;
  });
}

function crescentHornGeometry(side: -1 | 1): THREE.BufferGeometry {
  return cachedGeo(`crescent_horn_${side}`, () => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(side * 0.035, 0.065, -0.01),
      new THREE.Vector3(side * 0.048, 0.135, 0.012),
      new THREE.Vector3(side * 0.008, 0.195, 0.045),
    ]);
    const g = new THREE.TubeGeometry(curve, 16, 0.022, 8, false);
    // Taper radius gently toward tip
    const pos = g.getAttribute('position') as THREE.BufferAttribute;
    const rings = 17;
    const ringVerts = pos.count / rings;
    for (let r = 0; r < rings; r++) {
      const t = r / (rings - 1);
      const pinch = Math.max(0.18, 1 - t * 0.82);
      const center = curve.getPointAt(t);
      for (let v = 0; v < ringVerts; v++) {
        const idx = r * ringVerts + v;
        const dx = pos.getX(idx) - center.x;
        const dy = pos.getY(idx) - center.y;
        const dz = pos.getZ(idx) - center.z;
        pos.setXYZ(idx, center.x + dx * pinch, center.y + dy * pinch, center.z + dz * pinch);
      }
    }
    g.computeVertexNormals();
    return g;
  });
}

/**
 * Proportions per body type: sculpted round/pear head with cream face mask over compact articulated body.
 */
interface BodyPlan {
  body: [number, number, number];
  bodyY: number;
  bodyZ: number;
  head: number;
  headY: number;
  headZ: number;
  legs: 0 | 2 | 4;
  legLen: number;
  legSpread: [number, number];
  wool?: boolean;
}

const PLANS: Record<Genome['body'], BodyPlan> = {
  bean: { body: [0.175, 0.175, 0.195], bodyY: 0.2, bodyZ: -0.03, head: 0.208, headY: 0.43, headZ: 0.06, legs: 4, legLen: 0.06, legSpread: [0.095, 0.09] },
  puff: { body: [0.21, 0.18, 0.22], bodyY: 0.2, bodyZ: -0.02, head: 0.192, headY: 0.38, headZ: 0.1, legs: 4, legLen: 0.04, legSpread: [0.11, 0.1], wool: true },
  drop: { body: [0.21, 0.225, 0.195], bodyY: 0.25, bodyZ: 0, head: 0.0, headY: 0.33, headZ: 0.02, legs: 2, legLen: 0.06, legSpread: [0.09, 0.02] },
  pear: { body: [0.22, 0.195, 0.215], bodyY: 0.2, bodyZ: -0.02, head: 0.192, headY: 0.41, headZ: 0.07, legs: 4, legLen: 0.04, legSpread: [0.12, 0.09] },
  long: { body: [0.15, 0.145, 0.275], bodyY: 0.18, bodyZ: -0.06, head: 0.182, headY: 0.33, headZ: 0.2, legs: 4, legLen: 0.06, legSpread: [0.09, 0.15] },
};

export interface CreatureRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  bodyMesh: THREE.Mesh;
  eyes: THREE.Group[];
  mouth: THREE.Mesh;
  mouthOpen: THREE.Mesh;
  feet: THREE.Object3D[];
  arms: THREE.Object3D[];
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
  g.addColorStop(0, 'rgba(30,35,30,0.5)');
  g.addColorStop(1, 'rgba(30,35,30,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  shadowTex = new THREE.CanvasTexture(c);
  return shadowTex;
}

function furMaterial(map: THREE.Texture | null, color: string, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    map,
    color: map ? '#ffffff' : color,
    roughness: 0.78,
    sheen: 0.62,
    sheenColor: new THREE.Color(mixHex(color, '#FFFFFF', 0.34)),
    sheenRoughness: 0.45,
    bumpMap: map ? coatBumpMap() : null,
    bumpScale: map ? 0.007 : 0,
    ...extra,
  });
}

/** Build a richly sculpted Oddling creature mesh hierarchy from its genome. */
export function buildCreature(g: Genome, opts: { castShadow?: boolean } = {}): CreatureRig {
  const plan = PLANS[g.body];
  const isLong = g.body === 'long';
  const isDrop = g.body === 'drop';
  const mats: THREE.Material[] = [];
  const cast = opts.castShadow ?? true;
  const shimmer = g.special.includes('shimmer');
  const crystal = g.special.includes('crystal_sheen');
  const isShadow = g.special.includes('shadow_veil') || g.pattern === 'dusk_runes';
  const isSky = g.special.includes('sky_aura') || g.pattern === 'cloud_swirl';
  const bodyTex = coatTexture(g, 'body');
  const headTex = coatTexture(g, 'head');
  const glowColor = new THREE.Color(
    g.pattern === 'sunburst'
      ? '#FFB347'
      : g.pattern === 'dusk_runes' || isShadow
        ? '#B78CFF'
        : isSky
          ? '#A8DCFF'
          : mixHex(g.secondaryColor, '#C9B6F2', 0.4),
  );
  const extra: Partial<THREE.MeshPhysicalMaterialParameters> = {
    iridescence: shimmer ? 0.9 : isSky ? 0.45 : 0,
    iridescenceIOR: 1.6,
    clearcoat: crystal ? 0.5 : 0,
    clearcoatRoughness: 0.35,
  };
  const bodyMat = furMaterial(bodyTex.map, g.mainColor, {
    ...extra,
    emissive: bodyTex.emissive ? glowColor : new THREE.Color(g.special.includes('sunkissed') ? '#3a2200' : '#000'),
    emissiveMap: bodyTex.emissive,
    emissiveIntensity: bodyTex.emissive ? 1.1 : 0.3,
  });
  const headMat = furMaterial(headTex.map, g.mainColor, {
    ...extra,
    emissive: headTex.emissive ? glowColor : new THREE.Color(g.special.includes('sunkissed') ? '#3a2200' : '#000'),
    emissiveMap: headTex.emissive,
    emissiveIntensity: headTex.emissive ? 1.1 : 0.3,
  });
  const coat = furMaterial(null, g.mainColor, extra);
  const creamCol = mixHex(g.secondaryColor, '#F7EEE2', 0.55);
  const creamMat = furMaterial(null, creamCol);
  const accent = furMaterial(null, g.secondaryColor);
  const pawMat = new THREE.MeshStandardMaterial({ color: mixHex(g.mainColor, '#2E222A', 0.72), roughness: 0.55 });
  const padMat = new THREE.MeshStandardMaterial({ color: mixHex(g.secondaryColor, '#F5C4CC', 0.45), roughness: 0.5 });
  const eyeMat = new THREE.MeshPhysicalMaterial({ color: mixHex(g.eyeColor, '#120E14', 0.55), roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02 });
  const eyeMat2 = g.eyeColor2 ? new THREE.MeshPhysicalMaterial({ color: mixHex(g.eyeColor2, '#120E14', 0.35), roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02 }) : eyeMat;
  const irisMat = new THREE.MeshBasicMaterial({ color: mixHex(g.eyeColor, '#FFFFFF', 0.16), transparent: true, opacity: 0.65 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#110D14' });
  const socketMat = new THREE.MeshStandardMaterial({ color: mixHex(g.mainColor, '#3A2632', 0.7), roughness: 0.9, transparent: true, opacity: 0.42, depthWrite: false });
  const browMat = furMaterial(null, mixHex(g.mainColor, '#2D242E', 0.25));
  const highlight = new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false });
  const noseMat = new THREE.MeshStandardMaterial({ color: g.special.includes('sprout') || isDrop ? '#E9B949' : isShadow ? '#B589F5' : '#D9826B', roughness: 0.35 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2B2027', roughness: 0.5 });
  const innerEar = furMaterial(null, isShadow ? '#C49BFF' : '#F2B8BF');
  const hornMat = new THREE.MeshPhysicalMaterial({
    color:
      g.horn === 'crystal'
        ? mixHex(g.secondaryColor, '#9FF5FF', 0.55)
        : g.horn === 'antler'
          ? '#4A3328'
          : g.horn === 'crescent'
            ? mixHex(g.secondaryColor, '#EBD6FF', 0.55)
            : mixHex(g.secondaryColor, '#F6F1E8', 0.5),
    roughness: g.horn === 'crystal' ? 0.05 : g.horn === 'crescent' ? 0.25 : 0.55,
    transmission: g.horn === 'crystal' ? 0.45 : 0,
    thickness: 0.2,
    emissive: g.horn === 'crystal' ? new THREE.Color('#2a8b95') : g.horn === 'crescent' ? new THREE.Color('#8054C8') : new THREE.Color('#000'),
    emissiveIntensity: g.horn === 'crescent' ? 0.45 : 0.8,
  });
  const leafMat = new THREE.MeshStandardMaterial({ color: mixHex('#7FBF6A', g.secondaryColor, 0.2), roughness: 0.55, side: THREE.DoubleSide });
  mats.push(
    bodyMat, headMat, coat, creamMat, accent, pawMat, padMat, eyeMat, irisMat, pupilMat,
    socketMat, browMat, highlight, noseMat, dark, innerEar, hornMat, leafMat,
  );
  if (eyeMat2 !== eyeMat) mats.push(eyeMat2);

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // ── body (sculpted LatheGeometry silhouettes) ──────
  let bodyMesh: THREE.Mesh;
  if (isDrop) {
    bodyMesh = new THREE.Mesh(bodyLathe('drop'), headMat);
    bodyMesh.scale.set(0.22, 0.23, 0.21);
    bodyMesh.position.set(0, 0.27, 0);
  } else {
    bodyMesh = new THREE.Mesh(bodyLathe(g.body), bodyMat);
    bodyMesh.scale.set(...plan.body);
    bodyMesh.position.set(0, plan.bodyY, plan.bodyZ);
  }
  bodyMesh.castShadow = cast;
  body.add(bodyMesh);

  if (plan.wool) {
    const woolMat = furMaterial(null, mixHex(g.mainColor, '#FFFFFF', 0.35));
    mats.push(woolMat);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const y = plan.bodyY + (i % 2 ? 0.07 : -0.02);
      const b = new THREE.Mesh(SPHERE_LO(), woolMat);
      b.scale.setScalar(0.075 + (i % 3) * 0.01);
      b.position.set(Math.cos(a) * plan.body[0] * 0.92, y, plan.bodyZ + Math.sin(a) * plan.body[2] * 0.92);
      b.castShadow = cast;
      body.add(b);
    }
  }
  if (g.body === 'pear') {
    for (const side of [-1, 1]) {
      const haunch = new THREE.Mesh(SPHERE_LO(), bodyMat);
      haunch.scale.set(0.11, 0.11, 0.12);
      haunch.position.set(side * 0.14, 0.14, plan.bodyZ - 0.06);
      haunch.castShadow = cast;
      body.add(haunch);
    }
  }
  if (isDrop) {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const petal = new THREE.Mesh(SPHERE_LO(), creamMat);
      petal.scale.set(0.062, 0.032, 0.056);
      petal.position.set(Math.cos(a) * 0.175, 0.14, Math.sin(a) * 0.165);
      body.add(petal);
    }
  } else {
    // Layered plush neck ruff / chest bib tufts
    for (let i = 0; i < 5; i++) {
      const t = new THREE.Mesh(SPHERE_LO(), creamMat);
      const mid = 1 - Math.abs(i - 2) * 0.2;
      t.scale.set(0.048 * mid, 0.046 * mid, 0.032);
      t.position.set((i - 2) * 0.032, plan.bodyY + 0.065 - Math.abs(i - 2) * 0.018, plan.bodyZ + plan.body[2] * 0.9);
      body.add(t);
    }
  }

  // ── legs + sculpted 3-toe paws ────────────────────
  const feet: THREE.Object3D[] = [];
  const legSpots: [number, number][] =
    plan.legs === 4
      ? [
          [-plan.legSpread[0], plan.bodyZ + plan.legSpread[1]],
          [plan.legSpread[0], plan.bodyZ + plan.legSpread[1]],
          [-plan.legSpread[0], plan.bodyZ - plan.legSpread[1]],
          [plan.legSpread[0], plan.bodyZ - plan.legSpread[1]],
        ]
      : [[-0.075, 0.02], [0.075, 0.02]];
  for (const [lx, lz] of legSpots) {
    const hip = new THREE.Group();
    const hipY = isDrop ? 0.1 : plan.bodyY - plan.body[1] * 0.45;
    hip.position.set(lx, hipY, lz);
    const leg = new THREE.Mesh(LEG(), isDrop ? pawMat : bodyMat);
    const r = isDrop ? 0.019 : 0.046;
    const len = hipY - 0.03;
    leg.scale.set(r, (len / 3.4) + r * 0.2, r);
    leg.position.y = -len / 2;
    leg.castShadow = cast;
    const paw = new THREE.Mesh(SPHERE_LO(), pawMat);
    paw.scale.set(isDrop ? 0.036 : 0.052, 0.027, isDrop ? 0.05 : 0.062);
    paw.position.set(0, -len + 0.005, 0.016);
    paw.castShadow = cast;
    hip.add(leg, paw);
    // 3 sculpted front toes per paw
    for (const tOff of [-1, 0, 1]) {
      const toe = new THREE.Mesh(SPHERE_LO(), tOff === 0 ? pawMat : padMat);
      toe.scale.set(isDrop ? 0.012 : 0.016, isDrop ? 0.01 : 0.013, isDrop ? 0.018 : 0.022);
      toe.position.set(tOff * (isDrop ? 0.015 : 0.022), -len + 0.002, (isDrop ? 0.05 : 0.064) - Math.abs(tOff) * 0.008);
      hip.add(toe);
    }
    body.add(hip);
    feet.push(hip);
  }

  // ── sculpted head + facial anatomy ────────────────
  const head = new THREE.Group();
  const HR = isDrop ? 0.22 : plan.head;
  head.position.set(0, isDrop ? 0.27 : plan.headY, isDrop ? 0 : plan.headZ);
  body.add(head);
  if (!isDrop) {
    const skull = new THREE.Mesh(headLathe(), headMat);
    skull.scale.set(HR * 1.12, HR * 0.94, HR);
    skull.castShadow = cast;
    head.add(skull);

    // Sculpted cheek mounds + layered cheek tufts
    for (const side of [-1, 1]) {
      const cheek = new THREE.Mesh(SPHERE_LO(), creamMat);
      cheek.scale.set(HR * 0.34, HR * 0.26, HR * 0.25);
      cheek.position.set(side * HR * 0.62, -HR * 0.26, HR * 0.62);
      head.add(cheek);

      for (let k = 0; k < 3; k++) {
        const tuft = new THREE.Mesh(CONE(), k === 1 ? accent : headMat);
        tuft.scale.set(HR * (0.21 - k * 0.03), HR * (0.44 - k * 0.07), HR * 0.14);
        tuft.position.set(side * HR * (1.06 - k * 0.04), -HR * (0.08 + k * 0.16), HR * (0.06 - k * 0.03));
        tuft.rotation.set(0, 0, side * (-1.85 - k * 0.26));
        head.add(tuft);
      }
    }
    if (plan.wool) {
      for (let k = -1; k <= 1; k++) {
        const crown = new THREE.Mesh(SPHERE_LO(), creamMat);
        crown.scale.setScalar(HR * (0.28 - Math.abs(k) * 0.04));
        crown.position.set(k * HR * 0.24, HR * 0.92, HR * 0.08);
        head.add(crown);
      }
    }
    // Gentle sculpted muzzle pad across all heads (pronounced on noodle/long)
    const muzzle = new THREE.Mesh(SPHERE_LO(), creamMat);
    muzzle.scale.set(HR * (isLong ? 0.44 : 0.3), HR * (isLong ? 0.3 : 0.22), HR * (isLong ? 0.36 : 0.2));
    muzzle.position.set(0, -HR * (isLong ? 0.2 : 0.25), HR * (isLong ? 0.85 : 0.88));
    head.add(muzzle);
  }

  const sx = isDrop ? 1 : 1.12;
  const faceY = -HR * 0.04;
  const eyeR = HR * 0.34;
  const eyes: THREE.Group[] = [];
  [-1, 1].forEach((side, i) => {
    const ang = side * 0.5;
    const ex = Math.sin(ang) * HR * sx * 0.95;
    const ez = Math.cos(ang) * HR * 0.86;
    const socket = new THREE.Mesh(SPHERE_LO(), socketMat);
    socket.scale.set(eyeR * 1.16, eyeR * 1.15, eyeR * 0.45);
    socket.position.set(ex * 0.98, faceY, ez * 0.99);
    socket.rotation.y = ang;
    head.add(socket);

    // Expressive sculpted brow ridge over each eye
    const brow = new THREE.Mesh(SPHERE_LO(), browMat);
    brow.scale.set(eyeR * 0.85, eyeR * 0.24, eyeR * 0.35);
    brow.position.set(ex * 0.97, faceY + eyeR * 1.05, ez * 1.02);
    brow.rotation.set(0.2, ang, side * -0.14);
    head.add(brow);

    const eye = new THREE.Group();
    eye.position.set(ex, faceY, ez);
    eye.rotation.y = ang * 0.9;
    const ball = new THREE.Mesh(SPHERE(), i === 0 ? eyeMat : eyeMat2);
    ball.scale.set(eyeR, eyeR * 1.06, eyeR * 0.56);
    const iris = new THREE.Mesh(SPHERE_LO(), irisMat);
    iris.scale.set(eyeR * 0.68, eyeR * 0.68, eyeR * 0.22);
    iris.position.set(0, -eyeR * 0.1, eyeR * 0.42);
    const pupil = new THREE.Mesh(SPHERE_LO(), pupilMat);
    pupil.scale.set(eyeR * 0.36, eyeR * 0.4, eyeR * 0.16);
    pupil.position.set(0, -eyeR * 0.04, eyeR * 0.51);
    const hl = new THREE.Mesh(SPHERE_LO(), highlight);
    hl.scale.set(eyeR * 0.24, eyeR * 0.28, eyeR * 0.1);
    hl.position.set(eyeR * 0.32, eyeR * 0.36, eyeR * 0.54);
    const hl2 = new THREE.Mesh(SPHERE_LO(), highlight);
    hl2.scale.setScalar(eyeR * 0.095);
    hl2.position.set(-eyeR * 0.28, -eyeR * 0.3, eyeR * 0.53);
    eye.add(ball, iris, pupil, hl, hl2);
    head.add(eye);
    eyes.push(eye);
  });

  const nose = new THREE.Mesh(SPHERE_LO(), noseMat);
  const beak = isDrop || g.special.includes('sprout');
  nose.scale.set(beak ? HR * 0.17 : HR * 0.085, beak ? HR * 0.075 : HR * 0.058, beak ? HR * 0.15 : HR * 0.065);
  nose.position.set(0, faceY - eyeR * 0.72, HR * 0.99);
  head.add(nose);
  const mouth = new THREE.Mesh(cachedGeo('mouth', () => new THREE.TorusGeometry(1, 0.28, 6, 14, Math.PI)), dark);
  mouth.scale.setScalar(HR * 0.075);
  mouth.position.set(0, faceY - eyeR * 1.1, HR * 0.95);
  mouth.rotation.z = Math.PI;
  head.add(mouth);
  const mouthOpen = new THREE.Mesh(SPHERE_LO(), dark);
  mouthOpen.scale.set(HR * 0.085, HR * 0.095, HR * 0.032);
  mouthOpen.position.copy(mouth.position);
  mouthOpen.visible = false;
  head.add(mouthOpen);

  // ── sculpted ears / crest ─────────────────────────
  const ears: THREE.Object3D[] = [];
  const topY = HR * 0.78;
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * HR * 0.62, topY, -HR * 0.05);
    pivot.rotation.z = -side * 0.42;
    let made = true;
    switch (g.ear) {
      case 'round': {
        const e = new THREE.Mesh(SPHERE(), coat);
        e.scale.set(HR * 0.38, HR * 0.38, HR * 0.16);
        e.position.y = HR * 0.18;
        const inner = new THREE.Mesh(SPHERE_LO(), innerEar);
        inner.scale.set(HR * 0.24, HR * 0.24, HR * 0.065);
        inner.position.set(0, HR * 0.18, HR * 0.11);
        const fluff = new THREE.Mesh(SPHERE_LO(), creamMat);
        fluff.scale.set(HR * 0.14, HR * 0.12, HR * 0.09);
        fluff.position.set(0, HR * 0.05, HR * 0.12);
        pivot.add(e, inner, fluff);
        break;
      }
      case 'pointed': {
        const e = new THREE.Mesh(CONE(), coat);
        e.scale.set(HR * 0.36, HR * 0.98, HR * 0.17);
        e.position.y = HR * 0.44;
        const inner = new THREE.Mesh(CONE(), innerEar);
        inner.scale.set(HR * 0.22, HR * 0.68, HR * 0.065);
        inner.position.set(0, HR * 0.37, HR * 0.11);
        const tuft = new THREE.Mesh(CONE(), accent);
        tuft.scale.set(HR * 0.12, HR * 0.25, HR * 0.09);
        tuft.position.set(0, HR * 0.94, 0);
        pivot.add(e, inner, tuft);
        break;
      }
      case 'leaf': {
        const shape = new THREE.Shape();
        shape.moveTo(0, 0);
        shape.quadraticCurveTo(0.6, 0.45, 0, 1.15);
        shape.quadraticCurveTo(-0.6, 0.45, 0, 0);
        const e = new THREE.Mesh(
          cachedGeo('leafear2', () => new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3 })),
          leafMat,
        );
        e.scale.setScalar(HR * 0.64);
        e.rotation.z = -side * 0.25;
        pivot.add(e);
        break;
      }
      case 'floppy': {
        const e = new THREE.Mesh(SPHERE(), coat);
        e.scale.set(HR * 0.23, HR * 0.58, HR * 0.14);
        e.position.set(side * HR * 0.22, -HR * 0.32, 0);
        e.rotation.z = side * 0.75;
        const tip = new THREE.Mesh(SPHERE_LO(), accent);
        tip.scale.set(HR * 0.18, HR * 0.2, HR * 0.12);
        tip.position.set(side * HR * 0.34, -HR * 0.62, 0.02);
        pivot.add(e, tip);
        pivot.position.y = topY * 0.55;
        break;
      }
      case 'feather': {
        for (let k = 0; k < 4; k++) {
          const f = new THREE.Mesh(CONE(), k % 2 ? accent : coat);
          f.scale.set(HR * 0.15, HR * (0.78 - k * 0.1), HR * 0.065);
          f.position.set(side * k * HR * 0.1, HR * 0.3, -k * HR * 0.06);
          f.rotation.z = -side * (0.15 + k * 0.32);
          pivot.add(f);
        }
        break;
      }
      default:
        made = false;
    }
    if (made) {
      head.add(pivot);
      ears.push(pivot);
    }
  }

  // Feathery crown crest tufts
  if (g.ear !== 'leaf' && !isDrop) {
    for (let k = 0; k < 3; k++) {
      const t = new THREE.Mesh(CONE(), k === 1 ? accent : coat);
      t.scale.set(HR * 0.13, HR * (0.44 - k * 0.07), HR * 0.085);
      t.position.set((k - 1) * HR * 0.16, HR * 0.87, -HR * 0.15 - k * 0.01);
      t.rotation.set(-0.5, 0, (k - 1) * -0.5);
      head.add(t);
    }
  }

  // ── horns (including crescent moon horns) ─────────
  if (g.horn !== 'none') {
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(side * HR * 0.32, HR * 0.86, HR * 0.08);
      // subtle horn collar ring
      const collar = new THREE.Mesh(SPHERE_LO(), creamMat);
      collar.scale.set(HR * 0.14, HR * 0.06, HR * 0.14);
      pivot.add(collar);
      switch (g.horn) {
        case 'nub': {
          const h = new THREE.Mesh(SPHERE_LO(), hornMat);
          h.scale.set(HR * 0.13, HR * 0.19, HR * 0.13);
          h.position.y = HR * 0.06;
          pivot.add(h);
          break;
        }
        case 'curved': {
          const curve = new THREE.CatmullRomCurve3(
            [new THREE.Vector3(0, 0, 0), new THREE.Vector3(side * 0.04, 0.07, -0.01), new THREE.Vector3(side * 0.1, 0.1, -0.03), new THREE.Vector3(side * 0.13, 0.06, -0.02)].map((v) =>
              v.multiplyScalar(HR / 0.25),
            ),
          );
          pivot.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, HR * 0.07, 8), hornMat));
          break;
        }
        case 'crescent': {
          const m = new THREE.Mesh(crescentHornGeometry(side as -1 | 1), hornMat);
          m.scale.setScalar(HR / 0.21);
          pivot.add(m);
          break;
        }
        case 'crystal': {
          for (let k = 0; k < 2; k++) {
            const h = new THREE.Mesh(cachedGeo('octa', () => new THREE.OctahedronGeometry(1, 0)), hornMat);
            h.scale.set(HR * 0.12, HR * (0.42 - k * 0.12), HR * 0.12);
            h.position.set(side * k * HR * 0.12, HR * (0.28 - k * 0.1), -k * HR * 0.08);
            h.rotation.z = -side * (0.15 + k * 0.45);
            pivot.add(h);
          }
          break;
        }
        case 'antler': {
          const k = HR / 0.2;
          const pts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(side * 0.02, 0.08, 0), new THREE.Vector3(side * -0.01, 0.15, 0.01), new THREE.Vector3(side * 0.03, 0.22, 0)].map((v) =>
            v.multiplyScalar(k),
          );
          pivot.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.012 * k, 6), hornMat));
          const br = [new THREE.Vector3(side * 0.01, 0.12, 0), new THREE.Vector3(side * 0.06, 0.16, 0), new THREE.Vector3(side * 0.08, 0.2, 0)].map((v) => v.multiplyScalar(k));
          pivot.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(br), 10, 0.009 * k, 6), hornMat));
          break;
        }
      }
      head.add(pivot);
    }
  }

  // ── tails ─────────────────────────────────────────
  const tails: THREE.Object3D[] = [];
  const tailCount = g.special.includes('twin_tail') ? 2 : g.tail === 'none' ? 0 : 1;
  for (let k = 0; k < tailCount; k++) {
    const pivot = new THREE.Group();
    const backZ = isDrop ? -0.2 : plan.bodyZ - plan.body[2] * 0.9;
    pivot.position.set(tailCount > 1 ? (k ? 0.05 : -0.05) : 0, isDrop ? 0.2 : plan.bodyY + 0.02, backZ);
    pivot.rotation.y = tailCount > 1 ? (k ? 0.4 : -0.4) : 0;
    switch (g.tail) {
      case 'nub': {
        const t = new THREE.Mesh(SPHERE_LO(), creamMat);
        t.scale.setScalar(0.058);
        t.position.z = -0.02;
        pivot.add(t);
        break;
      }
      case 'curly': {
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i <= 22; i++) {
          const a = i * 0.42;
          const r = 0.07 * (1 - i / 28);
          pts.push(new THREE.Vector3(0, 0.03 + Math.sin(a) * r + i * 0.005, -0.02 - i * 0.006 - Math.cos(a) * r + r));
        }
        pivot.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.023, 8), coat));
        break;
      }
      case 'fluffy': {
        for (let i = 0; i < 5; i++) {
          const plume = new THREE.Mesh(SPHERE(), i < 3 ? coat : creamMat);
          const s = 0.088 + Math.sin((i / 4) * Math.PI) * 0.042;
          plume.scale.set(s * 0.9, s, s * 1.15);
          plume.position.set(0, 0.04 + i * 0.055, -0.05 - i * 0.045 + (i > 2 ? (i - 2) * 0.03 : 0));
          plume.castShadow = cast;
          pivot.add(plume);
        }
        break;
      }
      case 'leaf': {
        const shape = new THREE.Shape();
        shape.moveTo(0, 0);
        shape.quadraticCurveTo(0.1, 0.12, 0, 0.3);
        shape.quadraticCurveTo(-0.1, 0.12, 0, 0);
        const t = new THREE.Mesh(
          cachedGeo('leaftail2', () => new THREE.ExtrudeGeometry(shape, { depth: 0.01, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 })),
          leafMat,
        );
        t.rotation.x = -2.1;
        pivot.add(t);
        break;
      }
      case 'wisp': {
        const wispMat = new THREE.MeshStandardMaterial({
          color: mixHex(g.secondaryColor, '#FFFFFF', 0.4),
          transparent: true,
          opacity: 0.85,
          emissive: new THREE.Color(g.secondaryColor),
          emissiveIntensity: 0.65,
        });
        mats.push(wispMat);
        for (let i = 0; i < 6; i++) {
          const s = new THREE.Mesh(SPHERE_LO(), wispMat);
          s.scale.setScalar(0.052 - i * 0.007);
          s.position.set(0, 0.04 + i * 0.038, -0.03 - i * 0.042);
          pivot.add(s);
        }
        break;
      }
      default:
        break;
    }
    body.add(pivot);
    tails.push(pivot);
  }

  // ── sculpted wings (feather, petal, tiny, bat, cloud) ──
  const wings: THREE.Object3D[] = [];
  if (g.wing !== 'none' || isDrop) {
    const wingMat = new THREE.MeshPhysicalMaterial({
      color:
        g.wing === 'petal'
          ? mixHex(g.secondaryColor, '#F0B9C8', 0.4)
          : g.wing === 'bat'
            ? mixHex(g.mainColor, '#291D3D', 0.55)
            : g.wing === 'cloud'
              ? '#FFFFFF'
              : g.wing === 'none'
                ? mixHex(g.mainColor, '#FFFFFF', 0.25)
                : mixHex(g.secondaryColor, '#FFFFFF', 0.5),
      roughness: g.wing === 'cloud' ? 0.92 : 0.6,
      sheen: 1,
      sheenColor: new THREE.Color(g.wing === 'bat' ? '#C49BFF' : '#ffffff'),
      emissive: g.wing === 'bat' ? new THREE.Color('#472A7A') : g.wing === 'cloud' ? new THREE.Color('#DCEFFF') : new THREE.Color('#000'),
      emissiveIntensity: g.wing === 'bat' ? 0.35 : g.wing === 'cloud' ? 0.22 : 0,
      side: THREE.DoubleSide,
      transparent: g.wing === 'petal' || g.wing === 'bat',
      opacity: g.wing === 'bat' ? 0.94 : 0.92,
    });
    mats.push(wingMat);

    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      if (isDrop && g.wing === 'none') {
        pivot.position.set(side * 0.2, 0.25, 0);
        const w = new THREE.Mesh(SPHERE_LO(), wingMat);
        w.scale.set(0.035, 0.08, 0.06);
        w.position.set(side * 0.02, -0.03, 0);
        w.rotation.z = side * 0.5;
        pivot.add(w);
      } else {
        pivot.position.set(side * (isDrop ? 0.15 : plan.body[0] * 0.7), isDrop ? 0.33 : plan.bodyY + plan.body[1] * 0.62, isDrop ? -0.12 : plan.bodyZ - 0.05);
        if (g.wing === 'bat') {
          const membrane = new THREE.Mesh(batWingGeometry(side as -1 | 1), wingMat);
          membrane.scale.setScalar(1.05);
          membrane.rotation.y = side * -0.4;
          const spar = new THREE.Mesh(LEG(), pawMat);
          spar.scale.set(0.011, 0.08, 0.011);
          spar.position.set(side * 0.12, 0.065, 0.01);
          spar.rotation.z = side * -1.2;
          pivot.add(membrane, spar);
        } else if (g.wing === 'cloud') {
          for (const [cx, cy, cz, r] of [
            [side * 0.07, 0.02, 0, 0.07],
            [side * 0.14, 0.05, -0.01, 0.058],
            [side * 0.19, 0.01, -0.02, 0.044],
            [side * 0.11, -0.04, -0.01, 0.048],
          ]) {
            const puff = new THREE.Mesh(SPHERE_LO(), wingMat);
            puff.scale.set(r * 1.15, r * 0.85, r * 0.72);
            puff.position.set(cx, cy, cz);
            pivot.add(puff);
          }
          pivot.rotation.y = side * 0.38;
        } else {
          const count = g.wing === 'tiny' ? 1 : 3;
          for (let k = 0; k < count; k++) {
            const w = new THREE.Mesh(SPHERE_LO(), wingMat);
            const len = g.wing === 'tiny' ? 0.095 : 0.165 - k * 0.03;
            w.scale.set(len, 0.052, 0.014);
            w.position.set(side * len * 0.8, -k * 0.035, -k * 0.012);
            w.rotation.z = side * (0.4 - k * 0.3);
            pivot.add(w);
          }
          pivot.rotation.y = side * 0.5;
        }
      }
      body.add(pivot);
      wings.push(pivot);
    }
  }

  // ── specials & orbiting 3D traits ─────────────────
  let sprout: THREE.Object3D | null = null;
  if (g.special.includes('sprout')) {
    sprout = new THREE.Group();
    sprout.position.set(0, HR * 0.95, 0);
    const stem = new THREE.Mesh(cachedGeo('stem', () => new THREE.CylinderGeometry(0.008, 0.011, 0.11, 6)), leafMat);
    stem.position.y = 0.055;
    sprout.add(stem);
    for (const side of [-1, 1]) {
      const leaf = new THREE.Mesh(SPHERE_LO(), leafMat);
      leaf.scale.set(0.055, 0.014, 0.03);
      leaf.position.set(side * 0.042, 0.105, 0);
      leaf.rotation.z = side * 0.45;
      sprout.add(leaf);
    }
    head.add(sprout);
  }
  const floaters: THREE.Object3D[] = [];
  if (g.special.includes('floaty') || isSky) {
    const cloudMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', emissive: '#DCEFFF', emissiveIntensity: 0.25, roughness: 0.9, transparent: true, opacity: 0.92 });
    mats.push(cloudMat);
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Group();
      for (let k = 0; k < 3; k++) {
        const s = new THREE.Mesh(SPHERE_LO(), cloudMat);
        s.scale.setScalar(0.032 + k * 0.006);
        s.position.x = (k - 1) * 0.03;
        c.add(s);
      }
      floaters.push(c);
      root.add(c);
    }
  }
  if (isShadow) {
    const moteMat = new THREE.MeshStandardMaterial({ color: '#D7B8FF', emissive: '#B78CFF', emissiveIntensity: 0.9, roughness: 0.3 });
    mats.push(moteMat);
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Mesh(cachedGeo('octa', () => new THREE.OctahedronGeometry(1, 0)), moteMat);
      c.scale.set(0.025, 0.04, 0.025);
      floaters.push(c);
      root.add(c);
    }
  }

  const height = isDrop ? 0.5 : plan.headY + HR * 0.95;
  const emoteMat = new THREE.SpriteMaterial({ map: emoteTexture('heart'), transparent: true, depthWrite: false, depthTest: false });
  mats.push(emoteMat);
  const emote = new THREE.Sprite(emoteMat);
  emote.scale.setScalar(0.0001);
  emote.position.set(0, height + 0.3, 0);
  emote.renderOrder = 10;
  root.add(emote);

  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false });
  mats.push(shadowMat);
  const shadow = new THREE.Mesh(cachedGeo('shadowplane', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), shadowMat);
  shadow.scale.set(0.55, 1, isLong ? 0.75 : 0.55);
  shadow.position.y = 0.01;
  shadow.userData.noInk = true;
  root.add(shadow);

  if (g.special.includes('glow') || g.pattern === 'glowmarks' || g.pattern === 'starfreckles' || isShadow || isSky) {
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDotTexture(), color: glowColor, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }));
    mats.push(halo.material);
    halo.scale.setScalar(height * 2.2);
    halo.position.y = height * 0.5;
    body.add(halo);
  }

  body.scale.setScalar(g.size);
  return {
    root,
    body,
    head,
    bodyMesh,
    eyes,
    mouth,
    mouthOpen,
    feet,
    arms: [],
    ears,
    tails,
    wings,
    floaters,
    sprout,
    emote,
    shadow,
    height: height * g.size,
    gait: BODY_TYPES[g.body].gait,
    isLong,
    materials: mats,
    bodyYaw: 0,
    currentEmote: null,
    emoteScale: 0,
    blink: 0,
    blinkTimer: 2 + Math.random() * 3,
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
  lookYaw: number;
  emote: EmoteIcon | null;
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
  rig.body.scale.z = rig.body.scale.x * (1.5 - squash * 0.5);
  rig.body.rotation.x = THREE.MathUtils.lerp(rig.body.rotation.x, tilt * 0.6, Math.min(1, dt * 8));
  rig.body.rotation.z = THREE.MathUtils.lerp(rig.body.rotation.z, roll * 0.6, Math.min(1, dt * 8));
  rig.bodyYaw = THREE.MathUtils.lerp(rig.bodyYaw, THREE.MathUtils.clamp(a.lookYaw, -0.8, 0.8), Math.min(1, dt * 5));
  rig.head.rotation.y = rig.bodyYaw;
  rig.head.rotation.z = THREE.MathUtils.lerp(rig.head.rotation.z, roll * 1.2 + (investigating ? 0.25 : 0), Math.min(1, dt * 6));
  rig.head.rotation.x = THREE.MathUtils.lerp(
    rig.head.rotation.x,
    tilt * 0.8 + (sleeping ? 0.25 : 0) + (a.moving ? Math.sin(ph * 2) * 0.03 : Math.sin(t * 1.1) * 0.02),
    Math.min(1, dt * 8),
  );

  const n = rig.feet.length;
  rig.feet.forEach((hip, i) => {
    const phase = n === 4 ? (i === 0 || i === 3 ? 0 : Math.PI) : i * Math.PI;
    const swing = a.moving ? Math.sin(ph + phase) * 0.7 * Math.max(0.4, moveAmt) : 0;
    hip.rotation.x = THREE.MathUtils.lerp(hip.rotation.x, swing + (sleeping ? -0.9 : 0), Math.min(1, dt * 14));
  });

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
    f.rotation.y = t * 1.2 + i;
  });
  if (rig.sprout) rig.sprout.rotation.z = Math.sin(t * 2.3) * 0.15 + (a.moving ? Math.sin(ph) * 0.2 : 0);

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
  rig.emote.position.y = rig.height + 0.24 + Math.sin(t * 2) * 0.02 + jumpY;
}

/** Give a creature's parts their own ink line ids (lines appear where head meets body, around ears, eyes…). */
export function inkCreature(rig: CreatureRig, base: number): void {
  markInk(rig.root, base + 1);
  markInk(rig.head, base + 2);
  for (const e of rig.ears) markInk(e, base + 3);
  for (const t of rig.tails) markInk(t, base + 4);
  for (const e of rig.eyes) markInk(e, base + 5);
  for (const f of rig.feet) markInk(f, base + 6);
  for (const w of rig.wings) markInk(w, base + 7);
}
