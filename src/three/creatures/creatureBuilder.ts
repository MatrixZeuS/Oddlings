import * as THREE from 'three';
import { getStageScaleModifier } from '../../game/growth/growthEngine';
import { Creature, CreatureTraits, GrowthStage } from '../../types/creature';
import { getSoftContactShadowTexture } from '../utils/webglContext';
import { getCreaturePatternTexture } from './patternTexture';

export interface CreatureRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftWing: THREE.Object3D | null;
  rightWing: THREE.Object3D | null;
  tailGroup: THREE.Group;
  leftLeg: THREE.Object3D | null;
  rightLeg: THREE.Object3D | null;
  floatingOrbs: THREE.Object3D | null;
  eyelids: THREE.Mesh[];
  groundShadow: THREE.Mesh;
  hitProxy: THREE.Mesh;
  baseBodyY: number;
  isFloatie: boolean;
}

function makeEarOrHornPair(
  style: CreatureTraits['earHornStyle'],
  mainMat: THREE.Material,
  secMat: THREE.Material,
  hornMat: THREE.Material,
  leafMat: THREE.Material,
): THREE.Group {
  const group = new THREE.Group();
  const sides = [-1, 1];

  for (const side of sides) {
    if (style === 'round_ears') {
      const ear = new THREE.Group();
      const outer = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), mainMat);
      outer.scale.set(1, 1, 0.55);
      const inner = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), secMat);
      inner.position.set(0, 0, 0.035);
      inner.scale.set(1, 1, 0.5);
      ear.add(outer, inner);
      ear.position.set(side * 0.22, 0.22, 0.02);
      ear.rotation.z = -side * 0.35;
      group.add(ear);
    } else if (style === 'pointed_ears') {
      const ear = new THREE.Group();
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.28, 12), mainMat);
      cone.position.y = 0.12;
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 10), secMat);
      inner.position.set(0, 0.1, 0.04);
      ear.add(cone, inner);
      ear.position.set(side * 0.19, 0.18, 0.02);
      ear.rotation.z = -side * 0.38;
      ear.rotation.x = 0.15;
      group.add(ear);
    } else if (style === 'leaf_ears') {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.quadraticCurveTo(0.11, 0.14, 0, 0.32);
      shape.quadraticCurveTo(-0.11, 0.14, 0, 0);
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.025,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.012,
        bevelSegments: 2,
      });
      const leaf = new THREE.Mesh(geo, leafMat);
      leaf.position.set(side * 0.17, 0.16, 0);
      leaf.rotation.z = -side * 0.65;
      leaf.rotation.y = side * 0.25;
      group.add(leaf);
    } else if (style === 'small_horns') {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 12), hornMat);
      horn.position.set(side * 0.14, 0.27, 0.06);
      horn.rotation.z = -side * 0.25;
      horn.rotation.x = 0.2;
      group.add(horn);
    } else if (style === 'curved_horns') {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 0.07, 0.12, -0.02),
        new THREE.Vector3(side * 0.12, 0.22, -0.08),
        new THREE.Vector3(side * 0.06, 0.28, -0.13),
      ]);
      const horn = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.036, 8, false), hornMat);
      horn.position.set(side * 0.13, 0.18, 0.04);
      group.add(horn);
    }
  }

  return group;
}

function makeEyes(
  style: CreatureTraits['eyeStyle'],
  eyeColor: string,
  eyelidMat: THREE.Material,
): { eyeGroup: THREE.Group; eyelids: THREE.Mesh[] } {
  const eyeGroup = new THREE.Group();
  const eyelids: THREE.Mesh[] = [];

  const irisMat = new THREE.MeshStandardMaterial({
    color: eyeColor,
    roughness: 0.16,
    metalness: 0.05,
  });
  const scleraMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.2,
  });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const buildSingleEye = (x: number, y: number, radius: number, sleepy = false) => {
    const holder = new THREE.Group();
    holder.position.set(x, y, 0);

    if (style === 'expressive') {
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.18, 14, 12), scleraMat);
      sclera.scale.set(1, 1.1, 0.6);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.85, 14, 12), irisMat);
      pupil.position.z = radius * 0.34;
      pupil.scale.set(1, 1.08, 0.55);
      const shine = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.28, 8, 8), shineMat);
      shine.position.set(radius * 0.28, radius * 0.3, radius * 0.68);
      holder.add(sclera, pupil, shine);
    } else {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(radius, 14, 12), irisMat);
      ball.scale.set(1, 1.08, 0.65);
      const shine = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.28, 8, 8), shineMat);
      shine.position.set(radius * 0.28, radius * 0.28, radius * 0.52);
      holder.add(ball, shine);
    }

    // Top eyelid for blinking & sleepy gaze
    const lidGeo = new THREE.SphereGeometry(radius * 1.24, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const lid = new THREE.Mesh(lidGeo, eyelidMat);
    lid.position.z = radius * 0.06;
    lid.rotation.x = sleepy ? -0.15 : -1.25;
    lid.userData.baseLidRotX = sleepy ? -0.15 : -1.25;
    holder.add(lid);
    eyelids.push(lid);

    eyeGroup.add(holder);
  };

  if (style === 'tiny') {
    buildSingleEye(-0.11, 0.02, 0.036);
    buildSingleEye(0.11, 0.02, 0.036);
  } else if (style === 'sleepy') {
    buildSingleEye(-0.125, 0.02, 0.065, true);
    buildSingleEye(0.125, 0.02, 0.065, true);
  } else if (style === 'asymmetrical') {
    buildSingleEye(-0.125, 0.03, 0.076);
    buildSingleEye(0.125, 0.01, 0.052);
  } else if (style === 'expressive') {
    buildSingleEye(-0.13, 0.03, 0.074);
    buildSingleEye(0.13, 0.03, 0.074);
  } else {
    buildSingleEye(-0.125, 0.02, 0.064);
    buildSingleEye(0.125, 0.02, 0.064);
  }

  return { eyeGroup, eyelids };
}

function makeTail(
  style: CreatureTraits['tailStyle'],
  mainMat: THREE.Material,
  secMat: THREE.Material,
  leafMat: THREE.Material,
): THREE.Group {
  const tailGroup = new THREE.Group();

  if (style === 'short') {
    const nub = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), secMat);
    nub.position.set(0, 0.04, -0.06);
    nub.scale.set(1, 0.9, 1.2);
    tailGroup.add(nub);
  } else if (style === 'fluffy') {
    const puffs = [
      [0, 0.06, -0.08, 0.13],
      [-0.06, 0.12, -0.14, 0.1],
      [0.06, 0.11, -0.14, 0.1],
      [0, 0.16, -0.18, 0.11],
    ];
    for (const [x, y, z, r] of puffs) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), secMat);
      m.position.set(x, y, z);
      tailGroup.add(m);
    }
  } else if (style === 'curly') {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.08, -0.16),
      new THREE.Vector3(0.08, 0.2, -0.22),
      new THREE.Vector3(0, 0.28, -0.12),
      new THREE.Vector3(-0.04, 0.22, -0.16),
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.042, 8, false), mainMat);
    tailGroup.add(tube);
  } else if (style === 'leaf') {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.18, 8), leafMat);
    stem.rotation.x = -Math.PI * 0.35;
    stem.position.set(0, 0.06, -0.08);
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(0.12, 0.12, 0, 0.28);
    shape.quadraticCurveTo(-0.12, 0.12, 0, 0);
    const leafGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.02,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(0, 0.12, -0.14);
    leaf.rotation.x = -Math.PI * 0.38;
    tailGroup.add(stem, leaf);
  } else if (style === 'long') {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -0.04, -0.2),
      new THREE.Vector3(0, 0.04, -0.42),
      new THREE.Vector3(0, 0.16, -0.56),
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.05, 8, false), mainMat);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), secMat);
    tip.position.set(0, 0.16, -0.56);
    tailGroup.add(tube, tip);
  }

  return tailGroup;
}

function makeWingsOrFins(
  style: CreatureTraits['wingFinStyle'],
  secMat: THREE.Material,
  leafMat: THREE.Material,
  orbMat: THREE.Material,
): {
  leftWing: THREE.Object3D | null;
  rightWing: THREE.Object3D | null;
  floatingOrbs: THREE.Object3D | null;
} {
  if (style === 'none') {
    return { leftWing: null, rightWing: null, floatingOrbs: null };
  }

  if (style === 'floating_orbs') {
    const orbs = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), orbMat);
      orb.position.set(Math.cos(angle) * 0.48, 0.18 + (i % 2) * 0.08, Math.sin(angle) * 0.48);
      orbs.add(orb);
    }
    return { leftWing: null, rightWing: null, floatingOrbs: orbs };
  }

  const buildSide = (side: -1 | 1): THREE.Object3D => {
    const pivot = new THREE.Group();
    if (style === 'small_wings') {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.quadraticCurveTo(side * 0.24, 0.16, side * 0.3, 0.02);
      shape.quadraticCurveTo(side * 0.18, -0.1, 0, -0.06);
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.025,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.012,
        bevelSegments: 2,
      });
      const wing = new THREE.Mesh(geo, secMat);
      pivot.add(wing);
    } else if (style === 'leaf_wings') {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.quadraticCurveTo(side * 0.26, 0.24, side * 0.36, 0.12);
      shape.quadraticCurveTo(side * 0.22, -0.08, 0, -0.04);
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.018,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 2,
      });
      const wing = new THREE.Mesh(geo, leafMat);
      pivot.add(wing);
    } else if (style === 'rounded_fins') {
      const fin = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), secMat);
      fin.scale.set(1.3, 0.35, 0.85);
      fin.position.set(side * 0.13, 0, 0);
      pivot.add(fin);
    }
    pivot.position.set(side * 0.29, 0.06, -0.04);
    return pivot;
  };

  return {
    leftWing: buildSide(-1),
    rightWing: buildSide(1),
    floatingOrbs: null,
  };
}

export function buildCreatureRig(
  creature: Pick<Creature, 'id' | 'traits' | 'growthStage'>,
  maxAnisotropy = 4,
): CreatureRig {
  const { traits, growthStage } = creature;
  const stageMod = getStageScaleModifier(growthStage);

  const root = new THREE.Group();
  root.userData.creatureId = creature.id;

  const patternTex = getCreaturePatternTexture(
    traits.patternStyle,
    traits.mainColor,
    traits.secondaryColor,
    traits.markingColor,
    maxAnisotropy,
  );

  // Varied PBR roughness across parts (Three.js skill >= 0.25 variance)
  const bodyMat = new THREE.MeshStandardMaterial({
    map: patternTex,
    color: 0xffffff,
    roughness: traits.bodyType === 'blob' ? 0.32 : 0.72,
    metalness: 0.02,
  });

  const secondaryMat = new THREE.MeshStandardMaterial({
    color: traits.secondaryColor,
    roughness: 0.62,
    metalness: 0.02,
  });

  const hornMat = new THREE.MeshStandardMaterial({
    color: traits.markingColor,
    roughness: 0.3,
    metalness: 0.08,
  });

  const leafMat = new THREE.MeshStandardMaterial({
    color: '#73C288',
    roughness: 0.52,
    metalness: 0.02,
  });

  const cheekMat = new THREE.MeshStandardMaterial({
    color: '#F49D9F',
    roughness: 0.78,
  });

  const eyelidMat = new THREE.MeshStandardMaterial({
    color: traits.mainColor,
    roughness: 0.72,
  });

  const orbMat = new THREE.MeshStandardMaterial({
    color: traits.secondaryColor,
    emissive: traits.markingColor,
    emissiveIntensity: 0.45,
    roughness: 0.22,
  });

  const bodyPivot = new THREE.Group();
  const headGroup = new THREE.Group();

  let leftLeg: THREE.Object3D | null = null;
  let rightLeg: THREE.Object3D | null = null;
  let baseBodyY = 0.34;
  const isFloatie = traits.bodyType === 'floatie';

  const chub = (2 - traits.bodyProportion) * stageMod.chubbiness;
  const tall = traits.bodyProportion;

  if (traits.bodyType === 'puff') {
    baseBodyY = 0.34;
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.36, 22, 18), bodyMat);
    torso.scale.set(1.06 * chub, 0.94 * tall, 1.02 * chub);
    torso.castShadow = true;
    torso.receiveShadow = true;

    // Cozy neck ruff tufts
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI - Math.PI * 0.5;
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), secondaryMat);
      tuft.position.set(Math.sin(a) * 0.24, -0.14, Math.cos(a) * 0.25 + 0.04);
      bodyPivot.add(tuft);
    }
    bodyPivot.add(torso);

    const buildFoot = (side: -1 | 1) => {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), secondaryMat);
      f.scale.set(0.95, 0.65, 1.35);
      f.position.set(side * 0.16, -0.29, 0.08);
      f.castShadow = true;
      return f;
    };
    leftLeg = buildFoot(-1);
    rightLeg = buildFoot(1);
    bodyPivot.add(leftLeg, rightLeg);

    headGroup.position.set(0, 0.12, 0.28);
  } else if (traits.bodyType === 'blob') {
    baseBodyY = 0.31;
    // Smooth Lathe pear-drop silhouette
    const pts = [
      new THREE.Vector2(0.0, -0.28),
      new THREE.Vector2(0.34, -0.26),
      new THREE.Vector2(0.38, -0.1),
      new THREE.Vector2(0.32, 0.12),
      new THREE.Vector2(0.22, 0.32),
      new THREE.Vector2(0.0, 0.38),
    ];
    const blobGeo = new THREE.LatheGeometry(pts, 24);
    const blobBody = new THREE.Mesh(blobGeo, bodyMat);
    blobBody.scale.set(chub, tall, chub);
    blobBody.castShadow = true;
    blobBody.receiveShadow = true;

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), secondaryMat);
    belly.position.set(0, -0.06, 0.18);
    belly.scale.set(1, 0.9, 0.6);

    bodyPivot.add(blobBody, belly);
    headGroup.position.set(0, 0.12, 0.26);
  } else if (traits.bodyType === 'sprout') {
    baseBodyY = 0.35;
    const bulbPts = [
      new THREE.Vector2(0.0, -0.26),
      new THREE.Vector2(0.26, -0.22),
      new THREE.Vector2(0.34, 0.0),
      new THREE.Vector2(0.26, 0.24),
      new THREE.Vector2(0.08, 0.36),
      new THREE.Vector2(0.0, 0.38),
    ];
    const bulb = new THREE.Mesh(new THREE.LatheGeometry(bulbPts, 20), bodyMat);
    bulb.scale.set(chub, tall, chub);
    bulb.castShadow = true;

    // Crown stem & twin sprout leaves
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, 0.2, 8), leafMat);
    stem.position.set(0, 0.44 * tall, 0);
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0);
    leafShape.quadraticCurveTo(0.11, 0.11, 0, 0.24);
    leafShape.quadraticCurveTo(-0.11, 0.11, 0, 0);
    const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
      depth: 0.015,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    const sproutL = new THREE.Mesh(leafGeo, leafMat);
    sproutL.position.set(0, 0.52 * tall, 0);
    sproutL.rotation.set(0.3, 0, 0.75);
    const sproutR = new THREE.Mesh(leafGeo, leafMat);
    sproutR.position.set(0, 0.52 * tall, 0);
    sproutR.rotation.set(-0.2, 0, -0.75);

    bodyPivot.add(bulb, stem, sproutL, sproutR);

    const buildRootFoot = (side: -1 | 1) => {
      const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.09, 6, 10), secondaryMat);
      foot.rotation.x = Math.PI / 2;
      foot.position.set(side * 0.15, -0.27, 0.06);
      foot.castShadow = true;
      return foot;
    };
    leftLeg = buildRootFoot(-1);
    rightLeg = buildRootFoot(1);
    bodyPivot.add(leftLeg, rightLeg);

    headGroup.position.set(0, 0.1, 0.24);
  } else if (traits.bodyType === 'hopper') {
    baseBodyY = 0.4;
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.22, 8, 16), bodyMat);
    torso.scale.set(chub, tall, chub * 0.95);
    torso.castShadow = true;
    torso.position.y = 0.04;

    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), secondaryMat);
    chest.position.set(0, 0.02, 0.14);
    chest.scale.set(0.95, 1.05, 0.65);

    bodyPivot.add(torso, chest);

    // Big springy haunches & long feet
    const buildHopperLeg = (side: -1 | 1) => {
      const leg = new THREE.Group();
      const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), bodyMat);
      thigh.scale.set(0.75, 1.15, 1.1);
      const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.18, 6, 10), secondaryMat);
      foot.rotation.x = Math.PI / 2;
      foot.position.set(0, -0.14, 0.1);
      foot.castShadow = true;
      leg.add(thigh, foot);
      leg.position.set(side * 0.22, -0.18, -0.02);
      return leg;
    };
    leftLeg = buildHopperLeg(-1);
    rightLeg = buildHopperLeg(1);
    bodyPivot.add(leftLeg, rightLeg);

    headGroup.position.set(0, 0.16, 0.22);
  } else if (traits.bodyType === 'floatie') {
    baseBodyY = 0.52;
    // Lantern/jellyfish-like floating bell body
    const bellPts = [
      new THREE.Vector2(0.0, 0.34),
      new THREE.Vector2(0.24, 0.28),
      new THREE.Vector2(0.34, 0.05),
      new THREE.Vector2(0.28, -0.14),
      new THREE.Vector2(0.16, -0.2),
      new THREE.Vector2(0.0, -0.16),
    ];
    const bell = new THREE.Mesh(new THREE.LatheGeometry(bellPts, 22), bodyMat);
    bell.scale.set(chub, tall, chub);
    bell.castShadow = true;

    const underGlow = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), secondaryMat);
    underGlow.position.set(0, -0.14, 0);
    underGlow.scale.set(1, 0.65, 1);

    // Three gentle trailing ribbons
    for (let i = -1; i <= 1; i++) {
      const ribbon = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.16, 6, 8), secondaryMat);
      ribbon.position.set(i * 0.11, -0.26, -0.02);
      bodyPivot.add(ribbon);
    }

    bodyPivot.add(bell, underGlow);
    headGroup.position.set(0, 0.06, 0.26);
  } else {
    // longling: segmented caterpillar/otter noodle body
    baseBodyY = 0.28;
    const headSeg = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 14), bodyMat);
    headSeg.position.set(0, 0.08, 0.2);
    headSeg.scale.set(chub, tall, 1.05);
    headSeg.castShadow = true;

    const midSeg = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12), bodyMat);
    midSeg.position.set(0, 0.02, -0.06);
    midSeg.scale.set(chub * 0.96, 0.92, 1.15);
    midSeg.castShadow = true;

    const rearSeg = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), secondaryMat);
    rearSeg.position.set(0, -0.01, -0.32);
    rearSeg.scale.set(chub * 0.9, 0.88, 1.1);
    rearSeg.castShadow = true;

    bodyPivot.add(headSeg, midSeg, rearSeg);

    const buildNub = (side: -1 | 1, zPos: number) => {
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), secondaryMat);
      paw.position.set(side * 0.15, -0.18, zPos);
      paw.scale.set(0.9, 0.7, 1.2);
      return paw;
    };
    leftLeg = buildNub(-1, 0.16);
    rightLeg = buildNub(1, 0.16);
    bodyPivot.add(leftLeg, rightLeg, buildNub(-1, -0.24), buildNub(1, -0.24));

    headGroup.position.set(0, 0.1, 0.42);
  }

  // Facial features inside headGroup
  const { eyeGroup, eyelids } = makeEyes(traits.eyeStyle, traits.eyeColor, eyelidMat);
  eyeGroup.scale.setScalar(stageMod.headScale);

  // Cute rosy cheeks & button nose
  const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), cheekMat);
  cheekL.position.set(-0.17, -0.04, 0.01);
  cheekL.scale.set(1.2, 0.8, 0.5);
  const cheekR = cheekL.clone();
  cheekR.position.x = 0.17;

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), hornMat);
  nose.position.set(0, -0.02, 0.05);
  nose.scale.set(1.2, 0.85, 0.8);

  const earsHorns = makeEarOrHornPair(traits.earHornStyle, bodyMat, secondaryMat, hornMat, leafMat);
  earsHorns.position.set(0, 0.02, -0.14);

  headGroup.add(eyeGroup, cheekL, cheekR, nose, earsHorns);
  bodyPivot.add(headGroup);

  // Tail
  const tailGroup = makeTail(traits.tailStyle, bodyMat, secondaryMat, leafMat);
  tailGroup.position.set(0, -0.04, traits.bodyType === 'longling' ? -0.46 : -0.3);
  bodyPivot.add(tailGroup);

  // Wings / Fins / Orbs
  const { leftWing, rightWing, floatingOrbs } = makeWingsOrFins(
    traits.wingFinStyle,
    secondaryMat,
    leafMat,
    orbMat,
  );
  if (leftWing) bodyPivot.add(leftWing);
  if (rightWing) bodyPivot.add(rightWing);
  if (floatingOrbs) bodyPivot.add(floatingOrbs);

  const totalScale = traits.bodySize * stageMod.overallScale;
  bodyPivot.scale.setScalar(totalScale);
  bodyPivot.position.y = baseBodyY * totalScale;

  // Ground contact shadow disc (disjoint Y offset so no Z-fighting)
  const shadowMat = new THREE.MeshBasicMaterial({
    map: getSoftContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: isFloatie ? 0.38 : 0.52,
  });
  const groundShadow = new THREE.Mesh(new THREE.CircleGeometry(0.46 * totalScale, 20), shadowMat);
  groundShadow.rotation.x = -Math.PI / 2;
  groundShadow.position.y = 0.02;

  // Invisible simplified raycast hit proxy for effortless clicking/tapping on desktop & mobile
  const hitProxy = new THREE.Mesh(
    new THREE.SphereGeometry(0.58 * totalScale, 10, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.y = baseBodyY * totalScale + 0.08;
  hitProxy.userData.creatureId = creature.id;
  hitProxy.layers.enable(1);

  root.add(groundShadow, bodyPivot, hitProxy);

  return {
    root,
    bodyPivot,
    headGroup,
    leftWing,
    rightWing,
    tailGroup,
    leftLeg,
    rightLeg,
    floatingOrbs,
    eyelids,
    groundShadow,
    hitProxy,
    baseBodyY: baseBodyY * totalScale,
    isFloatie,
  };
}
