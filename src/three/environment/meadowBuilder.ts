import * as THREE from 'three';
import { groundHeightAt, MEADOW_ISLAND_RADIUS } from './terrainMath';

export interface MeadowEnvironment {
  group: THREE.Group;
  clouds: THREE.Group[];
  terrainMesh: THREE.Mesh;
  grassInstances: THREE.InstancedMesh;
}

function createGrassGroundTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#6FB976';
  ctx.fillRect(0, 0, size, size);

  // Soft watercolor meadow mottling
  const patches = [
    ['#7FC783', 85],
    ['#5EA867', 70],
    ['#8CD18C', 55],
    ['#569B5F', 65],
  ] as const;

  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < 120; i++) {
    const [col, maxR] = patches[i % patches.length];
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, 18 + rand() * maxR, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function buildMeadowEnvironment(maxAnisotropy = 4): MeadowEnvironment {
  const group = new THREE.Group();

  // 1. Sculpted Grass Island Top Cap (circular subdivided disc displaced by groundHeightAt)
  const topGeo = new THREE.CircleGeometry(MEADOW_ISLAND_RADIUS, 48);
  topGeo.rotateX(-Math.PI / 2);

  // Subdivide rings by converting or building a polar grid for smooth rolling hills
  const radialSegs = 22;
  const angularSegs = 48;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let rIdx = 0; rIdx <= radialSegs; rIdx++) {
    const frac = rIdx / radialSegs;
    const radius = frac * MEADOW_ISLAND_RADIUS;
    for (let aIdx = 0; aIdx <= angularSegs; aIdx++) {
      const theta = (aIdx / angularSegs) * Math.PI * 2;
      const x = Math.cos(theta) * radius;
      const z = Math.sin(theta) * radius;
      const y = groundHeightAt(x, z);
      positions.push(x, y, z);
      uvs.push(x / (MEADOW_ISLAND_RADIUS * 2) + 0.5, z / (MEADOW_ISLAND_RADIUS * 2) + 0.5);
    }
  }

  for (let rIdx = 0; rIdx < radialSegs; rIdx++) {
    for (let aIdx = 0; aIdx < angularSegs; aIdx++) {
      const a = rIdx * (angularSegs + 1) + aIdx;
      const b = a + angularSegs + 1;
      const c = a + 1;
      const d = b + 1;
      indices.push(a, c, b);
      indices.push(c, d, b);
    }
  }

  const grassGeo = new THREE.BufferGeometry();
  grassGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  grassGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  grassGeo.setIndex(indices);
  grassGeo.computeVertexNormals();
  topGeo.dispose();

  const grassMat = new THREE.MeshStandardMaterial({
    map: createGrassGroundTexture(maxAnisotropy),
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.0,
  });

  const terrainMesh = new THREE.Mesh(grassGeo, grassMat);
  terrainMesh.receiveShadow = true;
  terrainMesh.name = 'meadow_terrain';
  group.add(terrainMesh);

  // 2. Sculpted Floating Island Earth & Tapered Stone Underside (so it looks like a cozy floating world, never a flat slab)
  const rimMat = new THREE.MeshStandardMaterial({
    color: '#A78466',
    roughness: 0.92,
  });
  const rimGeo = new THREE.CylinderGeometry(MEADOW_ISLAND_RADIUS * 1.0, MEADOW_ISLAND_RADIUS * 0.86, 1.35, 36);
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.position.y = -0.92;
  rimMesh.receiveShadow = true;

  const stoneMat = new THREE.MeshStandardMaterial({
    color: '#8D867F',
    roughness: 0.95,
    flatShading: true,
  });
  const underCone = new THREE.Mesh(new THREE.ConeGeometry(MEADOW_ISLAND_RADIUS * 0.86, 5.2, 24), stoneMat);
  underCone.rotation.x = Math.PI;
  underCone.position.y = -4.15;

  // Accent rock spires hanging under the floating island
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.3 + (i % 2) * 0.5, 3.2, 7), stoneMat);
    spire.rotation.x = Math.PI;
    spire.position.set(Math.cos(a) * 5.2, -3.2, Math.sin(a) * 5.2);
    group.add(spire);
  }
  group.add(rimMesh, underCone);

  // 3. Instanced Meadow Grass Blades & Tiny Wildflowers (InstancedMesh with per-instance scale & tint)
  const bladeGeo = new THREE.ConeGeometry(0.06, 0.28, 5);
  bladeGeo.translate(0, 0.14, 0);
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.85,
  });
  const bladeCount = 180;
  const grassInstances = new THREE.InstancedMesh(bladeGeo, bladeMat, bladeCount);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  let gSeed = 1337;
  const gRand = () => {
    gSeed = (gSeed * 1664525 + 1013904223) % 4294967296;
    return gSeed / 4294967296;
  };

  for (let i = 0; i < bladeCount; i++) {
    const rad = Math.sqrt(gRand()) * (MEADOW_ISLAND_RADIUS - 1.4);
    const ang = gRand() * Math.PI * 2;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    // Skip pond center
    if ((x - 3.4) ** 2 + (z + 1.4) ** 2 < 2.1 * 2.1) {
      dummy.scale.setScalar(0.001);
    } else {
      const y = groundHeightAt(x, z);
      dummy.position.set(x, y - 0.02, z);
      dummy.rotation.set((gRand() - 0.5) * 0.25, gRand() * Math.PI * 2, (gRand() - 0.5) * 0.25);
      const s = 0.85 + gRand() * 0.3;
      dummy.scale.set(s, s * (0.8 + gRand() * 0.5), s);
    }
    dummy.updateMatrix();
    grassInstances.setMatrixAt(i, dummy.matrix);

    const tintMix = gRand();
    col.set(tintMix < 0.5 ? '#6BB872' : tintMix < 0.82 ? '#569F5F' : '#85CA82');
    grassInstances.setColorAt(i, col);
  }
  grassInstances.instanceMatrix.needsUpdate = true;
  if (grassInstances.instanceColor) grassInstances.instanceColor.needsUpdate = true;
  grassInstances.computeBoundingSphere();
  group.add(grassInstances);

  // 4. Soft Stylized Clouds Floating Around the Island Perimeter
  const clouds: THREE.Group[] = [];
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    roughness: 0.95,
    emissive: '#F2F6FA',
    emissiveIntensity: 0.2,
  });

  const cloudSpecs = [
    [-16, 4.5, -14, 1.3],
    [17, 5.8, -11, 1.5],
    [-19, 2.8, 10, 1.1],
    [15, 3.6, 14, 1.2],
    [0, 6.4, -20, 1.4],
  ];

  for (const [cx, cy, cz, cs] of cloudSpecs) {
    const cg = new THREE.Group();
    const puffs = [
      [0, 0, 0, 1.2],
      [-1.0, -0.15, 0.2, 0.85],
      [1.05, -0.1, -0.1, 0.9],
      [0.3, 0.45, 0.1, 0.75],
    ];
    for (const [px, py, pz, pr] of puffs) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(pr, 12, 10), cloudMat);
      m.position.set(px, py, pz);
      m.scale.set(1.2, 0.72, 1.0);
      cg.add(m);
    }
    cg.position.set(cx, cy, cz);
    cg.scale.setScalar(cs);
    cg.userData.baseX = cx;
    cg.userData.baseZ = cz;
    clouds.push(cg);
    group.add(cg);
  }

  return { group, clouds, terrainMesh, grassInstances };
}
