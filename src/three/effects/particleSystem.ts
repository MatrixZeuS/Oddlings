import * as THREE from 'three';

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  scale: number;
  color: THREE.Color;
}

const POOL_SIZE = 72;
const _dummy = new THREE.Object3D();

/**
 * Zero-GC pooled InstancedMesh particle ring buffer for hearts, sparkles, crumbs, and meadow pollen.
 */
export class PooledParticleSystem {
  public readonly mesh: THREE.InstancedMesh;
  private slots: ParticleSlot[] = [];
  private cursor = 0;

  constructor() {
    const geo = new THREE.IcosahedronGeometry(0.06, 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.mesh = new THREE.InstancedMesh(geo, mat, POOL_SIZE);
    this.mesh.frustumCulled = false;

    for (let i = 0; i < POOL_SIZE; i++) {
      this.slots.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        life: 1,
        scale: 0,
        color: new THREE.Color('#FFF3B0'),
      });
      _dummy.position.set(0, -50, 0);
      _dummy.scale.setScalar(0.0001);
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
      this.mesh.setColorAt(i, this.slots[i].color);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  public burst(x: number, y: number, z: number, hexColor: string, count = 8, speed = 1.2): void {
    for (let i = 0; i < count; i++) {
      const slot = this.slots[this.cursor];
      this.cursor = (this.cursor + 1) % POOL_SIZE;

      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      slot.active = true;
      slot.x = x + (Math.random() - 0.5) * 0.25;
      slot.y = y + Math.random() * 0.2;
      slot.z = z + (Math.random() - 0.5) * 0.25;
      slot.vx = Math.cos(angle) * speed * (0.4 + Math.random() * 0.6);
      slot.vy = 0.8 + Math.random() * 1.1;
      slot.vz = Math.sin(angle) * speed * (0.4 + Math.random() * 0.6);
      slot.age = 0;
      slot.life = 0.7 + Math.random() * 0.5;
      slot.scale = 0.8 + Math.random() * 0.6;
      slot.color.set(hexColor);
      this.mesh.setColorAt((this.cursor + POOL_SIZE - 1) % POOL_SIZE, slot.color);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  public update(dt: number): void {
    let anyChanged = false;
    for (let i = 0; i < POOL_SIZE; i++) {
      const s = this.slots[i];
      if (!s.active) continue;
      anyChanged = true;
      s.age += dt;
      if (s.age >= s.life) {
        s.active = false;
        _dummy.position.set(0, -50, 0);
        _dummy.scale.setScalar(0.0001);
        _dummy.updateMatrix();
        this.mesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      s.vy -= 1.2 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;

      const t = s.age / s.life;
      const pop = t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8;
      _dummy.position.set(s.x, s.y, s.z);
      _dummy.rotation.set(s.age * 3, s.age * 2, 0);
      _dummy.scale.setScalar(Math.max(0.001, s.scale * pop));
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
    }
    if (anyChanged) {
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  public dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
