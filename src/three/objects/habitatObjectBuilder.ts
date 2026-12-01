import * as THREE from 'three';
import { HabitatObjectType } from '../../types/habitat';
import { getSoftContactShadowTexture } from '../utils/webglContext';

const matCache = new Map<string, THREE.MeshStandardMaterial>();

function stdMat(color: string, roughness = 0.75, metalness = 0.02, emissive?: string): THREE.MeshStandardMaterial {
  const key = `${color}|${roughness}|${metalness}|${emissive || ''}`;
  const found = matCache.get(key);
  if (found) return found;
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...(emissive ? { emissive, emissiveIntensity: 0.65 } : {}),
  });
  matCache.set(key, mat);
  return mat;
}

function addContactShadow(group: THREE.Group, radius: number, opacity = 0.38): void {
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 18),
    new THREE.MeshBasicMaterial({
      map: getSoftContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity,
    }),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.02;
  group.add(disc);
}

/**
 * Builds composite 3-12 part procedural 3D meshes for all 23 habitat object types.
 * Every object is pivoted at bottom-center (y = 0) so it rests flush on groundHeightAt(x, z).
 */
export function buildHabitatObjectMesh(type: HabitatObjectType, objectId?: string): THREE.Group {
  const group = new THREE.Group();
  if (objectId) group.userData.habitatObjectId = objectId;

  switch (type) {
    case 'oak_tree': {
      addContactShadow(group, 1.3);
      const trunkMat = stdMat('#8D6E55', 0.92);
      const leafA = stdMat('#75BD82', 0.65);
      const leafB = stdMat('#8DD195', 0.62);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 1.55, 10), trunkMat);
      trunk.position.y = 0.77;
      trunk.castShadow = true;

      const rootFlare = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.45, 8), trunkMat);
      rootFlare.position.y = 0.22;

      const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.92, 1), leafA);
      c1.position.set(0, 2.05, 0);
      c1.castShadow = true;
      const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.66, 1), leafB);
      c2.position.set(-0.55, 1.85, 0.28);
      c2.castShadow = true;
      const c3 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 1), leafB);
      c3.position.set(0.5, 1.9, -0.22);
      c3.castShadow = true;
      group.add(trunk, rootFlare, c1, c2, c3);
      break;
    }

    case 'pine_tree': {
      addContactShadow(group, 1.05);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.9, 8), stdMat('#7D5E49', 0.92));
      trunk.position.y = 0.45;
      trunk.castShadow = true;
      const pineMatA = stdMat('#5EA87A', 0.68);
      const pineMatB = stdMat('#72BC8C', 0.64);

      const t1 = new THREE.Mesh(new THREE.ConeGeometry(0.88, 1.05, 10), pineMatA);
      t1.position.y = 1.2;
      t1.castShadow = true;
      const t2 = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.95, 10), pineMatB);
      t2.position.y = 1.82;
      t2.castShadow = true;
      const t3 = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.78, 10), pineMatA);
      t3.position.y = 2.4;
      t3.castShadow = true;
      group.add(trunk, t1, t2, t3);
      break;
    }

    case 'bush': {
      addContactShadow(group, 0.8);
      const bushMat = stdMat('#73BC7F', 0.7);
      const berryMat = stdMat('#E87D8A', 0.35);
      const puffs = [
        [0, 0.32, 0, 0.42],
        [-0.3, 0.25, 0.16, 0.3],
        [0.28, 0.26, -0.14, 0.32],
      ];
      for (const [x, y, z, r] of puffs) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), bushMat);
        m.position.set(x, y, z);
        m.castShadow = true;
        group.add(m);
      }
      const berries = [
        [-0.22, 0.42, 0.28],
        [0.18, 0.48, 0.24],
        [0.05, 0.35, -0.32],
      ];
      for (const [x, y, z] of berries) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), berryMat);
        b.position.set(x, y, z);
        group.add(b);
      }
      break;
    }

    case 'flower_cluster': {
      const stemMat = stdMat('#69B374', 0.75);
      const centerMat = stdMat('#F3D66B', 0.5);
      const petalColors = ['#F5B5C8', '#D9CEF1', '#FFFFFF', '#F7D7A8'];
      const spots = [
        [-0.2, 0.12, 0.24],
        [0.18, -0.1, 0.3],
        [0.04, 0.22, 0.26],
        [-0.12, -0.2, 0.2],
      ];
      spots.forEach(([x, z, h], idx) => {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, h, 6), stemMat);
        stem.position.set(x, h * 0.5, z);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), centerMat);
        head.position.set(x, h + 0.02, z);
        const petalMat = stdMat(petalColors[idx % petalColors.length], 0.55);
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          const petal = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), petalMat);
          petal.scale.set(1.2, 0.45, 0.9);
          petal.position.set(x + Math.cos(a) * 0.065, h + 0.01, z + Math.sin(a) * 0.065);
          group.add(petal);
        }
        group.add(stem, head);
      });
      break;
    }

    case 'mushroom_cluster': {
      addContactShadow(group, 0.65);
      const stalkMat = stdMat('#FAF0DC', 0.72);
      const capMatA = stdMat('#E78477', 0.42);
      const capMatB = stdMat('#F2B284', 0.42);
      const dotMat = stdMat('#FFFDF7', 0.5);

      const specs = [
        [0, 0, 0.42, 0.28, capMatA],
        [-0.26, 0.16, 0.28, 0.19, capMatB],
        [0.24, -0.14, 0.24, 0.16, capMatA],
      ] as const;

      for (const [x, z, h, r, cMat] of specs) {
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.26, r * 0.34, h, 10), stalkMat);
        stalk.position.set(x, h * 0.5, z);
        stalk.castShadow = true;
        const cap = new THREE.Mesh(
          new THREE.SphereGeometry(r, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
          cMat,
        );
        cap.position.set(x, h * 0.92, z);
        cap.castShadow = true;
        const dot = new THREE.Mesh(new THREE.SphereGeometry(r * 0.18, 8, 8), dotMat);
        dot.position.set(x + r * 0.3, h * 1.12, z + r * 0.2);
        group.add(stalk, cap, dot);
      }
      break;
    }

    case 'rock_cluster': {
      addContactShadow(group, 0.95);
      const rockA = stdMat('#A5AEB6', 0.88);
      const rockB = stdMat('#8F98A0', 0.92);
      const r1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 1), rockA);
      r1.scale.set(1.2, 0.78, 1.0);
      r1.position.set(0, 0.28, 0);
      r1.castShadow = true;
      const r2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 1), rockB);
      r2.position.set(0.4, 0.18, 0.2);
      r2.castShadow = true;
      const r3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), rockA);
      r3.position.set(-0.35, 0.15, -0.2);
      group.add(r1, r2, r3);
      break;
    }

    case 'pond': {
      const basinMat = stdMat('#9FB3B8', 0.85);
      const waterMat = new THREE.MeshStandardMaterial({
        color: '#8CD1EA',
        roughness: 0.12,
        metalness: 0.08,
        transparent: true,
        opacity: 0.86,
      });
      const padMat = stdMat('#6FC085', 0.6);
      const lotusMat = stdMat('#F7C5D6', 0.45);

      const bank = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.24, 10, 28), basinMat);
      bank.rotation.x = Math.PI / 2;
      bank.scale.set(1.12, 0.88, 0.65);
      bank.position.y = 0.06;

      const water = new THREE.Mesh(new THREE.CircleGeometry(1.72, 28), waterMat);
      water.rotation.x = -Math.PI / 2;
      water.scale.set(1.1, 0.86, 1);
      water.position.y = 0.05;
      water.receiveShadow = true;

      const pad1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 14), padMat);
      pad1.position.set(-0.55, 0.07, 0.25);
      const pad2 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.03, 14), padMat);
      pad2.position.set(0.62, 0.07, -0.3);
      const lotus = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), lotusMat);
      lotus.position.set(-0.55, 0.12, 0.25);

      group.add(bank, water, pad1, pad2, lotus);
      break;
    }

    case 'fern': {
      const fernMat = stdMat('#72BE82', 0.65);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.56, 6), fernMat);
        frond.position.set(Math.cos(a) * 0.18, 0.2, Math.sin(a) * 0.18);
        frond.rotation.z = -Math.cos(a) * 0.72;
        frond.rotation.x = Math.sin(a) * 0.72;
        group.add(frond);
      }
      break;
    }

    case 'fence': {
      addContactShadow(group, 0.65);
      const wood = stdMat('#C79F78', 0.82);
      const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.68, 8), wood);
      postL.position.set(-0.42, 0.34, 0);
      postL.castShadow = true;
      const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.68, 8), wood);
      postR.position.set(0.42, 0.34, 0);
      postR.castShadow = true;
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.09, 0.07), wood);
      railTop.position.set(0, 0.5, 0);
      const railBot = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.09, 0.07), wood);
      railBot.position.set(0, 0.25, 0);
      group.add(postL, postR, railTop, railBot);
      break;
    }

    case 'lantern': {
      addContactShadow(group, 0.45);
      const wood = stdMat('#8D6E55', 0.85);
      const iron = stdMat('#4F5561', 0.4, 0.45);
      const glow = stdMat('#FFF1B8', 0.25, 0.0, '#F5CB64');

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.88, 8), wood);
      post.position.y = 0.44;
      post.castShadow = true;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.05), iron);
      arm.position.set(0.1, 0.86, 0);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), glow);
      bulb.position.set(0.2, 0.72, 0);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.1, 8), iron);
      cap.position.set(0.2, 0.84, 0);
      group.add(post, arm, bulb, cap);
      break;
    }

    case 'mini_house': {
      addContactShadow(group, 1.35);
      const wall = stdMat('#FFF5E8', 0.82);
      const roof = stdMat('#E89984', 0.65);
      const wood = stdMat('#A87B56', 0.85);
      const win = stdMat('#F7E29C', 0.3, 0.0, '#E8C568');

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.94, 0.92, 12), wall);
      base.position.y = 0.46;
      base.castShadow = true;
      base.receiveShadow = true;
      const domeRoof = new THREE.Mesh(new THREE.ConeGeometry(1.14, 0.85, 12), roof);
      domeRoof.position.y = 1.32;
      domeRoof.castShadow = true;
      const door = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.26, 6, 8), wood);
      door.position.set(0, 0.32, 0.84);
      const windowMesh = new THREE.Mesh(new THREE.CircleGeometry(0.16, 12), win);
      windowMesh.position.set(0.62, 0.52, 0.62);
      windowMesh.rotation.y = Math.PI / 4;
      const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.45, 8), wood);
      chimney.position.set(-0.42, 1.48, -0.2);
      group.add(base, domeRoof, door, windowMesh, chimney);
      break;
    }

    case 'bridge': {
      addContactShadow(group, 1.2);
      const wood = stdMat('#C69C72', 0.84);
      const rail = stdMat('#A67C56', 0.86);
      for (let i = -3; i <= 3; i++) {
        const plank = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.96), wood);
        const archY = 0.16 + Math.cos((i / 3) * (Math.PI * 0.45)) * 0.18;
        plank.position.set(i * 0.28, archY, 0);
        plank.castShadow = true;
        group.add(plank);
      }
      for (const side of [-0.46, 0.46]) {
        const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.55, 8), rail);
        p1.position.set(-0.78, 0.32, side);
        const p2 = p1.clone();
        p2.position.x = 0.78;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.06, 0.06), rail);
        bar.position.set(0, 0.56, side);
        group.add(p1, p2, bar);
      }
      break;
    }

    case 'stone_path': {
      const stoneA = stdMat('#D3D7CF', 0.9);
      const stoneB = stdMat('#C3C7BF', 0.9);
      const stones = [
        [-0.25, -0.18, 0.26, stoneA],
        [0.18, -0.05, 0.22, stoneB],
        [-0.08, 0.24, 0.24, stoneA],
      ] as const;
      for (const [x, z, r, m] of stones) {
        const slab = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.06, 0.06, 8), m);
        slab.position.set(x, 0.03, z);
        slab.receiveShadow = true;
        group.add(slab);
      }
      break;
    }

    case 'play_ball': {
      addContactShadow(group, 0.42);
      const ballA = stdMat('#BFD9EA', 0.35);
      const stripe = stdMat('#F3E39D', 0.35);
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), ballA);
      sphere.position.y = 0.28;
      sphere.castShadow = true;
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.035, 8, 20), stripe);
      band.position.y = 0.28;
      band.rotation.x = Math.PI / 3;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), stdMat('#F2CDBA', 0.4));
      cap.position.y = 0.52;
      group.add(sphere, band, cap);
      break;
    }

    case 'food_bowl': {
      addContactShadow(group, 0.55);
      const ceramic = stdMat('#FFF5EB', 0.32);
      const rim = stdMat('#F2CDBA', 0.38);
      const berryR = stdMat('#E87D8A', 0.45);
      const berryB = stdMat('#8F9CE6', 0.45);

      const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.22, 16), ceramic);
      dish.position.y = 0.11;
      dish.castShadow = true;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.04, 8, 18), rim);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.22;

      const foodCoords = [
        [0, 0.24, 0, berryR],
        [-0.14, 0.22, 0.1, berryB],
        [0.14, 0.22, 0.08, berryR],
        [0.02, 0.22, -0.14, berryB],
        [-0.1, 0.24, -0.06, berryR],
      ] as const;
      for (const [x, y, z, m] of foodCoords) {
        const f = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), m);
        f.position.set(x, y, z);
        group.add(f);
      }
      group.add(dish, ring);
      break;
    }

    case 'water_station': {
      addContactShadow(group, 0.65);
      const stone = stdMat('#CED4DA', 0.82);
      const water = stdMat('#8CD1EA', 0.12, 0.08);
      const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.42, 12), stone);
      pedestal.position.y = 0.21;
      pedestal.castShadow = true;
      const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.36, 0.16, 16), stone);
      basin.position.y = 0.46;
      basin.castShadow = true;
      const pool = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16), water);
      pool.rotation.x = -Math.PI / 2;
      pool.position.y = 0.55;
      group.add(pedestal, basin, pool);
      break;
    }

    case 'resting_cushion': {
      addContactShadow(group, 0.7);
      const fabric = stdMat('#D9CEF1', 0.88);
      const trim = stdMat('#F3E39D', 0.72);
      const pad = new THREE.Mesh(new THREE.SphereGeometry(0.56, 18, 12), fabric);
      pad.scale.set(1.1, 0.34, 0.95);
      pad.position.y = 0.16;
      pad.castShadow = true;
      pad.receiveShadow = true;
      const button = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), trim);
      button.position.y = 0.33;
      const tasselA = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), trim);
      tasselA.position.set(0.58, 0.12, 0.2);
      const tasselB = tasselA.clone();
      tasselB.position.set(-0.58, 0.12, -0.2);
      group.add(pad, button, tasselA, tasselB);
      break;
    }

    case 'shelter_tent': {
      addContactShadow(group, 1.15);
      const fabric = stdMat('#B8DEC7', 0.82);
      const inner = stdMat('#4E6156', 0.9);
      const pole = stdMat('#A87B56', 0.85);

      const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.05, 1.25, 6), fabric);
      canopy.position.y = 0.64;
      canopy.castShadow = true;
      const doorway = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), inner);
      doorway.position.set(0, 0.28, 0.52);
      doorway.scale.set(0.85, 1.1, 0.6);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), pole);
      finial.position.y = 1.28;
      group.add(canopy, doorway, finial);
      break;
    }

    case 'wind_chime': {
      addContactShadow(group, 0.45);
      const wood = stdMat('#B88B63', 0.82);
      const chimeMat = stdMat('#F3E39D', 0.25, 0.35);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 1.15, 8), wood);
      post.position.set(-0.18, 0.57, 0);
      post.castShadow = true;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 0.05), wood);
      bar.position.set(0, 1.12, 0);
      for (let i = 0; i < 3; i++) {
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.32 - i * 0.05, 8), chimeMat);
        tube.position.set(0.02 + i * 0.08, 0.9, 0);
        group.add(tube);
      }
      group.add(post, bar);
      break;
    }

    case 'grass_patch': {
      const mat = stdMat('#95D69B', 0.86);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.02, 0.06, 16), mat);
      base.position.y = 0.03;
      base.receiveShadow = true;
      group.add(base);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 5), stdMat('#78C280', 0.82));
        tuft.position.set(Math.cos(a) * 0.45, 0.14, Math.sin(a) * 0.45);
        group.add(tuft);
      }
      break;
    }

    case 'small_hill': {
      const mound = new THREE.Mesh(
        new THREE.SphereGeometry(1.35, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
        stdMat('#87C78D', 0.88),
      );
      mound.scale.set(1.1, 0.45, 1.0);
      mound.receiveShadow = true;
      const capRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), stdMat('#A5AEB6', 0.9));
      capRock.position.set(0.4, 0.38, 0.2);
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), stdMat('#73BA7C', 0.85));
      tuft.position.set(-0.3, 0.42, -0.2);
      group.add(mound, capRock, tuft);
      break;
    }

    case 'soil_patch': {
      const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.94, 0.08, 14), stdMat('#A77F5D', 0.94));
      soil.position.y = 0.04;
      soil.receiveShadow = true;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.07, 8, 18), stdMat('#8F6A4A', 0.94));
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.05;
      const sprout = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 6), stdMat('#76C484', 0.7));
      sprout.position.y = 0.16;
      group.add(soil, rim, sprout);
      break;
    }

    case 'sand_patch': {
      const sand = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 1.02, 0.06, 16), stdMat('#EDD6A4', 0.92));
      sand.position.y = 0.03;
      sand.receiveShadow = true;
      const pebbleA = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), stdMat('#B8BFC4', 0.85));
      pebbleA.scale.set(1.2, 0.65, 1);
      pebbleA.position.set(0.65, 0.07, 0.35);
      const pebbleB = pebbleA.clone();
      pebbleB.position.set(-0.6, 0.07, -0.4);
      group.add(sand, pebbleA, pebbleB);
      break;
    }
  }

  return group;
}
