import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { HABITAT_ASSET_MAP } from '../../data/habitatAssets';
import { createRuntimeAI, stepCreatureAI } from '../../game/behaviors/behaviorEngine';
import { Creature, CreatureRuntimeAI } from '../../types/creature';
import { HabitatObject, HabitatObjectType, WeatherType } from '../../types/habitat';
import { checkPlacementValid } from '../../utils/validation';
import { animateCreatureRig } from '../animations/creatureAnimator';
import { buildCreatureRig, CreatureRig } from '../creatures/creatureBuilder';
import { PooledParticleSystem } from '../effects/particleSystem';
import { buildMeadowEnvironment, MeadowEnvironment } from '../environment/meadowBuilder';
import { groundHeightAt } from '../environment/terrainMath';
import { buildHabitatObjectMesh } from '../objects/habitatObjectBuilder';
import {
  attachRoomEnvironment,
  createStudioRenderer,
  detectSoftwareGl,
  disposeObject3D,
  scheduleAfterDraw,
} from '../utils/webglContext';

export type HabitatSceneMode = 'title' | 'play' | 'build';

export interface HabitatSceneCallbacks {
  onSelectCreature?: (creatureId: string | null) => void;
  onSyncPositions?: (positions: Record<string, { x: number; z: number; rotationY: number; state: Creature['behaviorState']; activity?: string; socialized?: boolean }>) => void;
  onPlaceRequest?: (x: number, z: number) => void;
  onSelectObject?: (objectId: string | null) => void;
  onTerrainClick?: (x: number, z: number) => void;
}

const _camTarget = new THREE.Vector3();
const _mouseNdc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();

export class HabitatSceneController {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private envTexture: THREE.Texture;
  private meadow: MeadowEnvironment;
  private particles: PooledParticleSystem;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fillLight: THREE.DirectionalLight;
  private selectionRing: THREE.Mesh;

  private creatureRigs = new Map<string, { rig: CreatureRig; creature: Creature; signature: string }>();
  private aiStates = new Map<string, CreatureRuntimeAI>();
  private habitatMeshes = new Map<string, { mesh: THREE.Group; signature: string }>();

  private ghostGroup: THREE.Group | null = null;
  private ghostType: HabitatObjectType | null = null;
  private ghostRotation = 0;
  private ghostGridSnap = false;
  private lastGhostPos: { x: number; z: number; valid: boolean } | null = null;

  private mode: HabitatSceneMode = 'play';
  private selectedCreatureId: string | null = null;
  private selectedObjectId: string | null = null;
  private focusCreatureId: string | null = null;
  private desiredCamTarget = new THREE.Vector3(0, 0.4, 0);
  private resettingCamera = false;
  private gameSpeed = 1;
  private weather: WeatherType = 'sunny';
  private dayPhase: 'morning' | 'afternoon' | 'evening' | 'night' = 'morning';

  private currentObjects: HabitatObject[] = [];
  private callbacks: HabitatSceneCallbacks;

  private softwareGl: boolean;
  private destroyed = false;
  private frameTimer = 0;
  private lastFrameMs = performance.now();
  private elapsed = 0;
  private syncAccumulator = 0;
  private pointerDownPos = { x: 0, y: 0 };
  private resizeObserver: ResizeObserver;

  constructor(
    container: HTMLElement,
    highQuality: boolean,
    callbacks: HabitatSceneCallbacks,
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.softwareGl = detectSoftwareGl();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#DCEEF8');
    this.scene.fog = new THREE.Fog('#DCEEF8', 48, 110);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 160);
    this.camera.position.set(11.5, 9.5, 13.5);

    this.renderer = createStudioRenderer(container, this.softwareGl, highQuality);
    this.envTexture = attachRoomEnvironment(this.renderer, this.scene);

    // Balanced outdoor daylight rig for vivid pastel readability
    this.hemiLight = new THREE.HemisphereLight('#E2F2FF', '#6F925D', 0.58);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#FFF3D9', 1.35);
    this.sunLight.position.set(12, 18, 10);
    if (!this.softwareGl && highQuality) {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(1024, 1024);
      this.sunLight.shadow.camera.near = 2;
      this.sunLight.shadow.camera.far = 45;
      const d = 13;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.bias = -0.0005;
      this.sunLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight('#C8E2FA', 0.32);
    this.fillLight.position.set(-10, 7, -9);
    this.scene.add(this.fillLight);

    // Meadow terrain + particles
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.meadow = buildMeadowEnvironment(maxAniso);
    this.scene.add(this.meadow.group);

    this.particles = new PooledParticleSystem();
    this.scene.add(this.particles.mesh);

    // Subtle selection indicator ring
    this.selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.68, 28),
      new THREE.MeshBasicMaterial({
        color: '#F3E39D',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      }),
    );
    this.selectionRing.rotation.x = -Math.PI / 2;
    this.selectionRing.visible = false;
    this.scene.add(this.selectionRing);

    // OrbitControls tuned for cozy diorama feel
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 0.4, 0);
    this.controls.enableDamping = !this.softwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = 5.5;
    this.controls.maxDistance = 26;
    this.controls.minPolarAngle = 0.35;
    this.controls.maxPolarAngle = Math.PI * 0.44;
    this.controls.panSpeed = 0.75;

    this.controls.addEventListener('start', () => {
      // Cancel scripted focus/reset when user grabs camera
      this.focusCreatureId = null;
      this.resettingCamera = false;
    });

    this.bindEvents();

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    if (!this.softwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.loop();
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerup', this.onPointerUp);
  }

  private handleResize(): void {
    if (this.destroyed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    if (w <= 0 || h <= 0) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.render(this.scene, this.camera);
  }

  private updateNdcFromPointer(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (this.mode !== 'build' || !this.ghostType || !this.ghostGroup) return;
    this.updateNdcFromPointer(e);
    _raycaster.layers.set(0);
    _raycaster.setFromCamera(_mouseNdc, this.camera);
    const hits = _raycaster.intersectObject(this.meadow.terrainMesh, false);
    if (hits.length > 0) {
      let x = hits[0].point.x;
      let z = hits[0].point.z;
      if (this.ghostGridSnap) {
        x = Math.round(x * 2) / 2;
        z = Math.round(z * 2) / 2;
      }
      const asset = HABITAT_ASSET_MAP[this.ghostType];
      const check = checkPlacementValid(x, z, asset.footprintRadius, this.currentObjects);
      const y = groundHeightAt(x, z);
      this.ghostGroup.visible = true;
      this.ghostGroup.position.set(x, y, z);
      this.ghostGroup.rotation.y = this.ghostRotation;
      this.tintGhost(check.valid);
      this.lastGhostPos = { x, z, valid: check.valid };
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    const moveDist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (moveDist > 7) return; // Was an orbit/pan drag, not a tap/click

    this.updateNdcFromPointer(e);

    if (this.mode === 'build') {
      // Place item if ghost active and valid
      if (this.ghostType) {
        _raycaster.layers.set(0);
        _raycaster.setFromCamera(_mouseNdc, this.camera);
        const hits = _raycaster.intersectObject(this.meadow.terrainMesh, false);
        if (hits.length > 0) {
          let x = hits[0].point.x;
          let z = hits[0].point.z;
          if (this.ghostGridSnap) {
            x = Math.round(x * 2) / 2;
            z = Math.round(z * 2) / 2;
          }
          const asset = HABITAT_ASSET_MAP[this.ghostType];
          const check = checkPlacementValid(x, z, asset.footprintRadius, this.currentObjects);
          if (check.valid) {
            this.particles.burst(x, groundHeightAt(x, z) + 0.3, z, '#B8DEC7', 10, 1.3);
            this.callbacks.onPlaceRequest?.(Number(x.toFixed(2)), Number(z.toFixed(2)));
            return;
          }
        }
      }

      // Otherwise check selecting a placed habitat object
      _raycaster.layers.set(0);
      _raycaster.setFromCamera(_mouseNdc, this.camera);
      const objRoots = Array.from(this.habitatMeshes.values()).map((v) => v.mesh);
      const objHits = _raycaster.intersectObjects(objRoots, true);
      if (objHits.length > 0) {
        let cur: THREE.Object3D | null = objHits[0].object;
        while (cur && !cur.userData.habitatObjectId) {
          cur = cur.parent;
        }
        if (cur?.userData.habitatObjectId) {
          this.callbacks.onSelectObject?.(cur.userData.habitatObjectId as string);
          return;
        }
      }
      const terrainHits = _raycaster.intersectObject(this.meadow.terrainMesh, false);
      if (terrainHits.length > 0 && this.callbacks.onTerrainClick) {
        let tx = terrainHits[0].point.x;
        let tz = terrainHits[0].point.z;
        if (this.ghostGridSnap) {
          tx = Math.round(tx * 2) / 2;
          tz = Math.round(tz * 2) / 2;
        }
        this.callbacks.onTerrainClick(Number(tx.toFixed(2)), Number(tz.toFixed(2)));
        return;
      }
      this.callbacks.onSelectObject?.(null);
      return;
    }

    if (this.mode === 'play') {
      // Raycast exclusively against creature hit proxies (Layer 1)
      _raycaster.layers.set(1);
      _raycaster.setFromCamera(_mouseNdc, this.camera);
      const proxies = Array.from(this.creatureRigs.values()).map((v) => v.rig.hitProxy);
      const hits = _raycaster.intersectObjects(proxies, false);
      if (hits.length > 0) {
        const cid = hits[0].object.userData.creatureId as string;
        this.callbacks.onSelectCreature?.(cid);
      } else {
        this.callbacks.onSelectCreature?.(null);
      }
    }
  };

  private tintGhost(valid: boolean): void {
    if (!this.ghostGroup) return;
    this.ghostGroup.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.isMesh && m.material) {
        const mat = m.material as THREE.MeshStandardMaterial;
        mat.transparent = true;
        mat.opacity = 0.58;
        if (mat.emissive) {
          mat.emissive.set(valid ? '#84D9A2' : '#E8736D');
          mat.emissiveIntensity = 0.55;
        }
      }
    });
  }

  public setMode(mode: HabitatSceneMode): void {
    this.mode = mode;
    this.controls.enabled = mode !== 'title';
    if (mode === 'title') {
      const angle = this.elapsed * 0.14 + 0.65;
      this.camera.position.set(Math.cos(angle) * 14.5, 8.2, Math.sin(angle) * 14.5);
      this.camera.lookAt(-1.8, 0.5, 0);
      this.renderer.render(this.scene, this.camera);
    }
    if (mode !== 'build') {
      this.setBuilderPreview(null, 0, false);
    }
  }

  public setBuilderPreview(type: HabitatObjectType | null, rotationY: number, gridSnap: boolean): void {
    this.ghostRotation = rotationY;
    this.ghostGridSnap = gridSnap;
    if (this.ghostType !== type) {
      if (this.ghostGroup) {
        this.scene.remove(this.ghostGroup);
        disposeObject3D(this.ghostGroup);
        this.ghostGroup = null;
      }
      this.ghostType = type;
      if (type) {
        this.ghostGroup = buildHabitatObjectMesh(type);
        this.ghostGroup.visible = false;
        this.scene.add(this.ghostGroup);
      }
    } else if (this.ghostGroup) {
      this.ghostGroup.rotation.y = rotationY;
      if (this.lastGhostPos) this.tintGhost(this.lastGhostPos.valid);
    }
  }

  public setSimulationParams(
    gameSpeed: number,
    weather: WeatherType,
    dayPhase: 'morning' | 'afternoon' | 'evening' | 'night',
  ): void {
    this.gameSpeed = gameSpeed;
    if (this.weather !== weather || this.dayPhase !== dayPhase) {
      this.weather = weather;
      this.dayPhase = dayPhase;
      this.updateAtmosphere();
    }
  }

  private updateAtmosphere(): void {
    let sky = '#DCEEF8';
    let sunCol = '#FFF3D9';
    let sunInt = 1.35;
    let hemiSky = '#E2F2FF';

    if (this.weather === 'golden' || this.dayPhase === 'evening') {
      sky = '#F6DEC9';
      sunCol = '#FFCC8F';
      sunInt = 1.25;
      hemiSky = '#FCE4CF';
    } else if (this.weather === 'misty') {
      sky = '#DFEAE5';
      sunCol = '#F2F5EC';
      sunInt = 1.0;
      hemiSky = '#DCEAE4';
    } else if (this.dayPhase === 'night') {
      sky = '#C5D3EB';
      sunCol = '#DCE7FF';
      sunInt = 0.82;
      hemiSky = '#B8CAE8';
    }

    (this.scene.background as THREE.Color).set(sky);
    if (this.scene.fog) {
      (this.scene.fog as THREE.Fog).color.set(sky);
    }
    this.sunLight.color.set(sunCol);
    this.sunLight.intensity = sunInt;
    this.hemiLight.color.set(hemiSky);
  }

  public setSelection(creatureId: string | null, objectId: string | null): void {
    this.selectedCreatureId = creatureId;
    this.selectedObjectId = objectId;
  }

  public focusOnCreature(creatureId: string | null): void {
    this.focusCreatureId = creatureId;
    this.resettingCamera = false;
  }

  public resetCamera(): void {
    this.focusCreatureId = null;
    this.resettingCamera = true;
    this.desiredCamTarget.set(0, 0.4, 0);
  }

  public triggerCreatureBurst(creatureId: string, type: 'feed' | 'play' | 'pet' | 'grow' | 'born'): void {
    const ai = this.aiStates.get(creatureId);
    if (!ai) return;
    ai.reactionTimer = 1.4;
    ai.reactionType = type;

    const y = groundHeightAt(ai.x, ai.z) + 0.55;
    const color =
      type === 'pet'
        ? '#F49D9F'
        : type === 'feed'
        ? '#F2B284'
        : type === 'play'
        ? '#BFD9EA'
        : '#F3E39D';
    this.particles.burst(ai.x, y, ai.z, color, 14, 1.4);
  }

  public syncCreatures(creatures: Creature[]): void {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const keepIds = new Set(creatures.map((c) => c.id));

    // Remove deleted creatures
    for (const [id, entry] of this.creatureRigs.entries()) {
      if (!keepIds.has(id)) {
        this.scene.remove(entry.rig.root);
        disposeObject3D(entry.rig.root);
        this.creatureRigs.delete(id);
        this.aiStates.delete(id);
      }
    }

    for (const c of creatures) {
      const sig = `${c.growthStage}|${JSON.stringify(c.traits)}`;
      const existing = this.creatureRigs.get(c.id);

      if (!existing || existing.signature !== sig) {
        if (existing) {
          this.scene.remove(existing.rig.root);
          disposeObject3D(existing.rig.root);
        }
        const rig = buildCreatureRig(c, maxAniso);
        this.scene.add(rig.root);
        this.creatureRigs.set(c.id, { rig, creature: c, signature: sig });

        if (!this.aiStates.has(c.id)) {
          this.aiStates.set(c.id, createRuntimeAI(c));
        }
      } else {
        existing.creature = c;
      }

      // Trigger reaction if recent interaction happened
      const ai = this.aiStates.get(c.id);
      if (ai && c.lastReaction && Date.now() - c.lastReaction.timestamp < 500 && ai.reactionTimer <= 0) {
        this.triggerCreatureBurst(c.id, c.lastReaction.type);
        if (c.behaviorState === 'eating' || c.behaviorState === 'playing') {
          ai.state = c.behaviorState;
          ai.stateTimer = 3.2;
        }
      }
    }
  }

  public syncHabitatObjects(objects: HabitatObject[]): void {
    this.currentObjects = objects;
    const keepIds = new Set(objects.map((o) => o.id));

    for (const [id, entry] of this.habitatMeshes.entries()) {
      if (!keepIds.has(id)) {
        this.scene.remove(entry.mesh);
        disposeObject3D(entry.mesh);
        this.habitatMeshes.delete(id);
      }
    }

    for (const obj of objects) {
      const sig = `${obj.type}|${obj.scale}`;
      const existing = this.habitatMeshes.get(obj.id);
      const y = groundHeightAt(obj.x, obj.z);

      if (!existing || existing.signature !== sig) {
        if (existing) {
          this.scene.remove(existing.mesh);
          disposeObject3D(existing.mesh);
        }
        const mesh = buildHabitatObjectMesh(obj.type, obj.id);
        mesh.position.set(obj.x, y, obj.z);
        mesh.rotation.y = obj.rotationY;
        mesh.scale.setScalar(obj.scale);
        this.scene.add(mesh);
        this.habitatMeshes.set(obj.id, { mesh, signature: sig });
      } else {
        existing.mesh.position.set(obj.x, y, obj.z);
        existing.mesh.rotation.y = obj.rotationY;
      }
    }
  }

  private loop = (): void => {
    if (this.destroyed) return;

    const nowMs = performance.now();
    const rawDt = Math.max(0.001, (nowMs - this.lastFrameMs) / 1000);
    this.lastFrameMs = nowMs;
    const dt = Math.min(rawDt, 0.05);
    this.elapsed += dt;

    // Gentle cloud drift
    for (let i = 0; i < this.meadow.clouds.length; i++) {
      const c = this.meadow.clouds[i];
      const baseX = c.userData.baseX as number;
      c.position.x = baseX + Math.sin(this.elapsed * 0.12 + i * 1.4) * 1.6;
    }

    // Step creature AI & procedural animations
    const simStep = this.gameSpeed === 0 ? 0 : dt * (this.gameSpeed === 2 ? 1.7 : 1.0);
    const allAIs = Array.from(this.aiStates.values());
    const allCreatures = Array.from(this.creatureRigs.values()).map((e) => e.creature);
    const syncPayload: Record<
      string,
      { x: number; z: number; rotationY: number; state: Creature['behaviorState']; activity?: string; socialized?: boolean }
    > = {};

    this.syncAccumulator += dt;
    const shouldEmitSync = this.syncAccumulator >= 0.75;
    if (shouldEmitSync) this.syncAccumulator = 0;

    for (const [id, entry] of this.creatureRigs.entries()) {
      const ai = this.aiStates.get(id);
      if (!ai) continue;

      let nextAI = ai;
      if (simStep > 0) {
        const res = stepCreatureAI(
          entry.creature,
          ai,
          allAIs,
          allCreatures,
          this.currentObjects,
          simStep,
        );
        nextAI = res.ai;
        this.aiStates.set(id, nextAI);

        if (shouldEmitSync || res.newActivity || res.socializedWithId) {
          syncPayload[id] = {
            x: Number(nextAI.x.toFixed(2)),
            z: Number(nextAI.z.toFixed(2)),
            rotationY: Number(nextAI.rotationY.toFixed(2)),
            state: nextAI.state,
            activity: res.newActivity,
            socialized: Boolean(res.socializedWithId),
          };
        }
      }

      const groundY = groundHeightAt(nextAI.x, nextAI.z);
      animateCreatureRig(entry.rig, entry.creature, nextAI, groundY, this.elapsed, dt);
    }

    if (shouldEmitSync && Object.keys(syncPayload).length > 0) {
      this.callbacks.onSyncPositions?.(syncPayload);
    }

    // Selection ring highlight
    if (this.mode === 'play' && this.selectedCreatureId) {
      const selAI = this.aiStates.get(this.selectedCreatureId);
      if (selAI) {
        this.selectionRing.visible = true;
        this.selectionRing.position.set(selAI.x, groundHeightAt(selAI.x, selAI.z) + 0.04, selAI.z);
        this.selectionRing.scale.setScalar(0.95 + Math.sin(this.elapsed * 4) * 0.06);
      } else {
        this.selectionRing.visible = false;
      }
    } else if (this.mode === 'build' && this.selectedObjectId) {
      const selObj = this.currentObjects.find((o) => o.id === this.selectedObjectId);
      if (selObj) {
        const asset = HABITAT_ASSET_MAP[selObj.type];
        this.selectionRing.visible = true;
        this.selectionRing.position.set(selObj.x, groundHeightAt(selObj.x, selObj.z) + 0.04, selObj.z);
        this.selectionRing.scale.setScalar(Math.max(1.0, asset.footprintRadius * 1.45));
      } else {
        this.selectionRing.visible = false;
      }
    } else {
      this.selectionRing.visible = false;
    }

    // Camera motion: title flyover vs focus vs reset vs user OrbitControls
    if (this.mode === 'title') {
      const angle = this.elapsed * 0.14 + 0.65;
      this.camera.position.set(Math.cos(angle) * 14.5, 8.2 + Math.sin(this.elapsed * 0.25) * 0.55, Math.sin(angle) * 14.5);
      this.camera.lookAt(-1.8, 0.5, 0);
    } else {
      if (this.focusCreatureId) {
        const ai = this.aiStates.get(this.focusCreatureId);
        if (ai) {
          const gy = groundHeightAt(ai.x, ai.z);
          _camTarget.set(ai.x, gy + 0.45, ai.z);
          const camDamp = 1 - Math.exp(-6 * dt);
          this.controls.target.lerp(_camTarget, camDamp);
          const desiredCamPos = _camTarget.clone().add(new THREE.Vector3(3.4, 2.5, 4.2));
          this.camera.position.lerp(desiredCamPos, camDamp * 0.8);
          if (this.camera.position.distanceTo(desiredCamPos) < 0.25) {
            this.focusCreatureId = null;
          }
        }
      } else if (this.resettingCamera) {
        const camDamp = 1 - Math.exp(-6 * dt);
        this.controls.target.lerp(this.desiredCamTarget, camDamp);
        const homePos = new THREE.Vector3(11.5, 9.5, 13.5);
        this.camera.position.lerp(homePos, camDamp);
        if (this.camera.position.distanceTo(homePos) < 0.2) {
          this.resettingCamera = false;
        }
      }
      this.controls.update();
    }

    this.particles.update(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.softwareGl) {
      scheduleAfterDraw(
        this.renderer,
        (id) => {
          this.frameTimer = id;
        },
        this.loop,
        75,
      );
    } else {
      this.frameTimer = requestAnimationFrame(this.loop);
    }
  };

  public dispose(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.frameTimer);
    clearTimeout(this.frameTimer);
    this.resizeObserver.disconnect();

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerup', this.onPointerUp);

    this.controls.dispose();
    this.particles.dispose();
    disposeObject3D(this.meadow.group);
    for (const entry of this.creatureRigs.values()) disposeObject3D(entry.rig.root);
    for (const entry of this.habitatMeshes.values()) disposeObject3D(entry.mesh);
    if (this.ghostGroup) disposeObject3D(this.ghostGroup);
    this.selectionRing.geometry.dispose();
    (this.selectionRing.material as THREE.Material).dispose();
    this.envTexture.dispose();

    this.renderer.dispose();
    if (dom.parentElement) {
      dom.parentElement.removeChild(dom);
    }
  }
}
