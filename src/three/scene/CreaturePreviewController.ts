import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Creature, CreatureRuntimeAI } from '../../types/creature';
import { animateCreatureRig } from '../animations/creatureAnimator';
import { buildCreatureRig, CreatureRig } from '../creatures/creatureBuilder';
import {
  attachRoomEnvironment,
  createStudioRenderer,
  detectSoftwareGl,
  disposeObject3D,
  scheduleAfterDraw,
} from '../utils/webglContext';

export class CreaturePreviewController {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private envTexture: THREE.Texture;
  private pedestal: THREE.Mesh;

  private rig: CreatureRig | null = null;
  private currentCreature: Pick<Creature, 'id' | 'traits' | 'growthStage'> | null = null;
  private previewAI: CreatureRuntimeAI;

  private softwareGl: boolean;
  private destroyed = false;
  private frameTimer = 0;
  private lastFrameMs = performance.now();
  private elapsed = 0;
  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, backgroundHex = '#EFF4EE') {
    this.container = container;
    this.softwareGl = detectSoftwareGl();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(backgroundHex);

    const w = container.clientWidth || 400;
    const h = container.clientHeight || 400;
    this.camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 40);
    this.camera.position.set(1.5, 1.05, 2.25);

    this.renderer = createStudioRenderer(container, this.softwareGl, true);
    this.envTexture = attachRoomEnvironment(this.renderer, this.scene);

    const hemi = new THREE.HemisphereLight('#FFFFFF', '#A9C8AF', 0.58);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight('#FFF7E8', 1.35);
    key.position.set(3, 5, 4);
    if (!this.softwareGl) {
      key.castShadow = true;
      key.shadow.mapSize.set(512, 512);
      key.shadow.bias = -0.0005;
    }
    this.scene.add(key);

    const rim = new THREE.DirectionalLight('#CBE4F8', 0.42);
    rim.position.set(-3, 3, -3);
    this.scene.add(rim);

    // Cozy grassy turntable pedestal
    this.pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.88, 0.95, 0.14, 32),
      new THREE.MeshStandardMaterial({ color: '#9CCF9E', roughness: 0.8 }),
    );
    this.pedestal.position.y = -0.07;
    this.pedestal.receiveShadow = true;
    this.scene.add(this.pedestal);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 0.38, 0);
    this.controls.enablePan = false;
    this.controls.enableDamping = !this.softwareGl;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 1.35;
    this.controls.maxDistance = 4.2;
    this.controls.minPolarAngle = 0.35;
    this.controls.maxPolarAngle = Math.PI * 0.48;

    this.previewAI = {
      id: 'preview',
      x: 0,
      z: 0,
      vx: 0,
      vz: 0,
      rotationY: 0,
      targetX: 0,
      targetZ: 0,
      targetCreatureId: null,
      targetObjectId: null,
      state: 'idle',
      stateTimer: 999,
      reactionTimer: 0,
      reactionType: null,
      walkDistance: 0,
      animPhase: 0,
    };

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.loop();
  }

  private handleResize(): void {
    if (this.destroyed) return;
    const w = this.container.clientWidth || 320;
    const h = this.container.clientHeight || 320;
    if (w <= 0 || h <= 0) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.render(this.scene, this.camera);
  }

  public setCreature(creature: Pick<Creature, 'id' | 'traits' | 'growthStage'>): void {
    if (this.rig) {
      this.scene.remove(this.rig.root);
      disposeObject3D(this.rig.root);
      this.rig = null;
    }
    this.currentCreature = creature;
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.rig = buildCreatureRig(creature, maxAniso);
    this.scene.add(this.rig.root);
    this.renderer.render(this.scene, this.camera);
  }

  public triggerJoy(): void {
    this.previewAI.reactionTimer = 1.2;
    this.previewAI.reactionType = 'play';
  }

  public resetCamera(): void {
    this.camera.position.set(1.5, 1.05, 2.25);
    this.controls.target.set(0, 0.38, 0);
    this.controls.update();
  }

  public zoomStep(delta: number): void {
    const dir = new THREE.Vector3().subVectors(this.camera.position, this.controls.target);
    const len = THREE.MathUtils.clamp(dir.length() + delta, 1.35, 4.2);
    dir.setLength(len);
    this.camera.position.copy(this.controls.target).add(dir);
    this.controls.update();
  }

  public setTurntableYaw(yawRadians: number): void {
    if (this.rig) {
      this.rig.root.rotation.y = yawRadians;
    }
    this.renderer.render(this.scene, this.camera);
  }

  public setZoomLevel(factor: number): void {
    const dir = new THREE.Vector3().subVectors(this.camera.position, this.controls.target);
    const baseLen = 2.7;
    const len = THREE.MathUtils.clamp(baseLen / Math.max(0.5, factor), 1.35, 4.2);
    dir.setLength(len);
    this.camera.position.copy(this.controls.target).add(dir);
    this.controls.update();
  }

  private loop = (): void => {
    if (this.destroyed) return;
    const nowMs = performance.now();
    const dt = Math.min(Math.max(0.001, (nowMs - this.lastFrameMs) / 1000), 0.05);
    this.lastFrameMs = nowMs;
    this.elapsed += dt;
    this.previewAI.animPhase += dt;
    if (this.previewAI.reactionTimer > 0) {
      this.previewAI.reactionTimer = Math.max(0, this.previewAI.reactionTimer - dt);
    }

    if (this.rig && this.currentCreature) {
      // Cast minimal Creature fields needed by animator
      animateCreatureRig(
        this.rig,
        this.currentCreature as Creature,
        this.previewAI,
        0,
        this.elapsed,
        dt,
      );
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    if (this.softwareGl) {
      scheduleAfterDraw(
        this.renderer,
        (id) => {
          this.frameTimer = id;
        },
        this.loop,
        85,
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
    this.controls.dispose();
    if (this.rig) disposeObject3D(this.rig.root);
    this.pedestal.geometry.dispose();
    (this.pedestal.material as THREE.Material).dispose();
    this.envTexture.dispose();
    this.renderer.dispose();
    const dom = this.renderer.domElement;
    if (dom.parentElement) dom.parentElement.removeChild(dom);
  }
}
