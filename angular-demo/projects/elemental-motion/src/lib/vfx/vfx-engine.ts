import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import type { VfxBackend, VfxPreset, VfxTargetKind } from './vfx-stage';
import { createFireLayer } from './fire';
import { createLightFlash, createLightLayer, createLightSource, createWaterDrips, createWaterLayer, createWaterSplash } from './materials';

export interface VfxTarget {
  element: HTMLElement;
  kind: VfxTargetKind;
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
}

export interface VfxInput {
  element: HTMLElement;
  type: 'enter' | 'move' | 'leave' | 'press' | 'release' | 'activate';
  x: number;
  y: number;
  keyboard: boolean;
  buttons: number;
}

/** One renderer and frame scheduler for the projected native controls in a stage. */
export class VfxEngine {
  private readonly renderer: THREE.WebGPURenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera(0, 1, 0, 1, -10, 10);
  private readonly quad = new THREE.PlaneGeometry(1, 1);
  private readonly time = uniform(0);
  private readonly intensity = uniform(0.8);
  private readonly materials: THREE.Material[] = [];
  private readonly fireLayers: ReturnType<typeof createFireLayer>[] = [];
  private readonly waterLayers: ReturnType<typeof createWaterLayer>[] = [];
  private readonly waterDrips: ReturnType<typeof createWaterDrips>[] = [];
  private readonly waterSplashes: ReturnType<typeof createWaterSplash>[] = [];
  private readonly lightLayers: ReturnType<typeof createLightLayer>[] = [];
  private readonly lightSource = createLightSource(this.quad);
  private readonly lightFlash = createLightFlash(this.quad);
  private readonly particleTexture = makeParticleTexture();
  private readonly particleMatrix = new THREE.Matrix4();
  private readonly particleColor = new THREE.Color();
  private readonly embers: Particle[] = [];
  private readonly ash: Particle[] = [];
  private readonly drops: Particle[] = [];
  private readonly emberSprites: THREE.InstancedMesh;
  private readonly ashSprites: THREE.InstancedMesh;
  private readonly dropSprites: THREE.InstancedMesh;
  private targets: VfxTarget[] = [];
  private effect: VfxPreset = 'fire';
  private motion = true;
  private visible = true;
  private ready = false;
  private frame = 0;
  private lastFrame = 0;
  private width = 1;
  private height = 1;
  private particleClock = 0;
  private waterMoveClock = 0;
  private impactIndex = 0;
  private splashIndex = 0;
  private flashAge = 100;
  private burstAges = [100, 100, 100, 100];

  constructor(canvas: HTMLCanvasElement, forceWebGL: boolean) {
    this.renderer = new THREE.WebGPURenderer({ canvas, alpha: true, antialias: true, forceWebGL });
    this.renderer.setClearColor(0x000000, 0);
    this.camera.position.z = 5;

    for (let index = 0; index < 4; index++) {
      const fire = createFireLayer(this.quad, this.time, this.intensity);
      fire.fire.visible = false;
      fire.smoke.visible = false;
      this.fireLayers.push(fire);
      this.scene.add(fire.fire, fire.smoke);
      this.materials.push(...fire.materials);

      const water = createWaterLayer(this.quad);
      water.mesh.position.z = -0.2;
      water.mesh.visible = false;
      this.waterLayers.push(water);
      this.scene.add(water.mesh);
      this.materials.push(water.material);

      const drips = createWaterDrips(this.quad);
      drips.mesh.visible = false;
      this.waterDrips.push(drips);
      this.scene.add(drips.mesh);
      this.materials.push(drips.material);

      const light = createLightLayer(this.quad, [0x777d70, 0x516862, 0x8c8170, 0x8c8170][index]);
      light.mesh.position.z = -0.1;
      light.mesh.visible = false;
      this.lightLayers.push(light);
      this.scene.add(light.mesh);
      this.materials.push(light.material);
    }
    for (let index = 0; index < 3; index++) {
      const splash = createWaterSplash(this.quad);
      splash.mesh.visible = false;
      this.waterSplashes.push(splash);
      this.scene.add(splash.mesh);
      this.materials.push(splash.material);
    }
    this.lightSource.mesh.visible = false;
    this.lightFlash.mesh.visible = false;
    this.scene.add(this.lightSource.mesh, this.lightFlash.mesh);
    this.materials.push(this.lightSource.material, this.lightFlash.material);

    const emberMaterial = new THREE.MeshBasicMaterial({ map: this.particleTexture, transparent: true, opacity: 0.96, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    const ashMaterial = new THREE.MeshBasicMaterial({ map: this.particleTexture, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide });
    const dropMaterial = new THREE.MeshBasicMaterial({ map: this.particleTexture, transparent: true, opacity: 1, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    this.emberSprites = new THREE.InstancedMesh(this.quad, emberMaterial, 150);
    this.ashSprites = new THREE.InstancedMesh(this.quad, ashMaterial, 120);
    this.dropSprites = new THREE.InstancedMesh(this.quad, dropMaterial, 180);
    for (const mesh of [this.emberSprites, this.ashSprites, this.dropSprites]) {
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.setColorAt(0, new THREE.Color(0xffffff));
    }
    this.emberSprites.position.z = 0.5;
    this.ashSprites.position.z = 0.6;
    this.dropSprites.position.z = 0.6;
    this.scene.add(this.emberSprites, this.ashSprites, this.dropSprites);
    this.materials.push(emberMaterial, ashMaterial, dropMaterial);
  }

  async initialize(): Promise<VfxBackend> {
    await this.renderer.init();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.ready = true;
    this.schedule();
    return 'isWebGPUBackend' in this.renderer.backend ? 'webgpu' : 'webgl2';
  }

  setEffect(effect: VfxPreset): void {
    this.effect = effect;
    this.syncMeshes();
    this.schedule();
  }

  setIntensity(value: number): void {
    this.intensity.value = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0.8;
    for (const layer of this.waterLayers) layer.intensity.value = this.intensity.value;
    for (const layer of this.waterDrips) layer.intensity.value = this.intensity.value;
    for (const splash of this.waterSplashes) splash.intensity.value = this.intensity.value;
    for (const layer of this.lightLayers) layer.intensity.value = this.intensity.value;
    this.lightSource.intensity.value = this.intensity.value;
    this.schedule();
  }

  setMotion(enabled: boolean): void {
    this.motion = enabled;
    if (!enabled) {
      for (const layer of this.fireLayers) {
        layer.hover.value = 0;
        layer.burst.value = 0;
      }
      for (const layer of this.lightLayers) layer.flash.value = 0;
      this.lightSource.flash.value = 0;
      this.lightFlash.strength.value = 0;
      for (const splash of this.waterSplashes) splash.age.value = 100;
    }
    this.syncMeshes();
    this.schedule();
  }

  setVisible(visible: boolean): void {
    this.visible = visible;
    this.schedule();
  }

  setLightPointer(x: number, y: number): void {
    if (this.effect !== 'light' || !this.motion) return;
    this.moveLight(x, y);
  }

  resize(width: number, height: number, targets: VfxTarget[]): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.targets = targets;
    this.camera.left = 0;
    this.camera.right = this.width;
    this.camera.top = 0;
    this.camera.bottom = this.height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.width, this.height, false);
    if (this.lightSource.mesh.position.x < 1 || this.lightSource.mesh.position.x > this.width || this.lightSource.mesh.position.y < 1 || this.lightSource.mesh.position.y > this.height) {
      this.moveLight(this.width / 2, this.height / 2);
    }
    this.syncMeshes();
    this.schedule();
  }

  input(input: VfxInput): void {
    if (!this.motion) return;
    const index = this.targets.findIndex((candidate) => candidate.element === input.element);
    const target = this.targets[index];
    if (!target || index >= this.fireLayers.length) return;
    if (this.effect === 'fire') {
      const layer = this.fireLayers[index];
      if (input.type === 'enter' || input.type === 'move') {
        layer.hover.value = 1;
        layer.hoverX.value = input.x - target.width / 2;
      }
      if (input.type === 'leave') layer.hover.value = 0;
      if (input.type === 'activate') {
        this.burstAges[index] = 0;
        layer.burstX.value = input.x - target.width / 2;
        for (let particle = 0; particle < 34; particle++) this.emitParticle('ember', target.x + input.x, target.y - 5);
        for (let particle = 0; particle < 52; particle++) this.emitParticle('ash', target.x + input.x, target.y - 5);
      }
    }
    if (this.effect === 'water') {
      if (input.type === 'activate' || (input.type === 'move' && input.buttons > 0 && this.time.value - this.waterMoveClock > 0.08)) {
        if (input.type === 'move') this.waterMoveClock = this.time.value;
        const layer = this.waterLayers[index];
        const impact = layer?.impacts[this.impactIndex++ % 4];
        impact?.value.set(input.x, input.y, this.time.value, input.type === 'move' ? 0.32 : 1);
        if (input.type === 'activate') {
          const splash = this.waterSplashes[this.splashIndex++ % this.waterSplashes.length];
          splash.age.value = 0;
          splash.mesh.position.x = target.x + input.x;
          splash.mesh.position.y = target.y + input.y;
          for (let particle = 0; particle < 38; particle++) this.emitParticle('drop', target.x + input.x, target.y + input.y, index);
        }
      }
    }
    if (this.effect === 'light' && input.type === 'activate') {
      this.moveLight(target.x + input.x, target.y + input.y);
      for (const layer of this.lightLayers) layer.pulseTime.value = this.time.value;
      this.flashAge = 0;
      this.lightFlash.mesh.position.x = target.x + input.x;
      this.lightFlash.mesh.position.y = target.y + input.y;
      for (const layer of this.lightLayers) layer.flashOrigin.value.set(target.x + input.x, target.y + input.y);
    }
  }

  async dispose(): Promise<void> {
    this.renderer.setAnimationLoop(null);
    this.scene.clear();
    for (const material of this.materials) material.dispose();
    this.quad.dispose();
    this.particleTexture.dispose();
    await this.renderer.dispose();
  }

  private syncMeshes(): void {
    const anchors = this.targets.slice(0, this.fireLayers.length);
    const active = this.effect === 'fire' && anchors.length > 0;
    this.emberSprites.visible = active && this.motion;
    this.ashSprites.visible = active && this.motion;
    this.dropSprites.visible = this.effect === 'water' && this.motion;
    this.fireLayers.forEach((layer, index) => this.positionFire(layer, anchors[index], active));
    this.waterLayers.forEach((layer, index) => this.positionLayer(layer, anchors[index], this.effect === 'water'));
    this.waterDrips.forEach((layer, index) => this.positionDrips(layer, anchors[index], this.effect === 'water'));
    this.lightLayers.forEach((layer, index) => this.positionLayer(layer, anchors[index], this.effect === 'light'));
    this.waterSplashes.forEach((splash) => splash.mesh.visible = this.effect === 'water' && this.motion);
    this.lightSource.mesh.visible = this.effect === 'light';
    this.lightFlash.mesh.visible = this.effect === 'light' && this.motion;
    if (this.effect === 'light' && this.lightSource.mesh.position.x === 0) this.moveLight(this.width / 2, this.height / 2);
  }

  private tick(): void {
    if (!this.visible) return;
    const now = performance.now() / 1000;
    const dt = Math.min(0.05, Math.max(0, now - this.lastFrame));
    this.lastFrame = now;
    if (this.motion) {
      this.time.value += dt;
      for (const layer of this.waterLayers) layer.time.value = this.time.value;
      for (const layer of this.waterDrips) layer.time.value = this.time.value;
      for (const layer of this.lightLayers) layer.time.value = this.time.value;
      this.fireLayers.forEach((layer, index) => {
        this.burstAges[index] += dt;
        layer.burst.value = Math.max(0, 1 - this.burstAges[index] / 0.85);
      });
      if (this.effect === 'fire') {
        this.particleClock += dt * (15 + this.intensity.value * 24);
        while (this.particleClock >= 1) {
          this.particleClock -= 1;
          const anchors = this.targets.slice(0, this.fireLayers.length);
          const target = anchors[Math.floor(Math.random() * anchors.length)];
          if (target) this.emitParticle(Math.random() < 0.8 ? 'ember' : 'ash', target.x + Math.random() * target.width, target.y);
        }
        this.updateParticles(dt);
      }
      if (this.effect === 'water') {
        for (const splash of this.waterSplashes) splash.age.value += dt;
        this.updateParticles(dt);
      }
      if (this.effect === 'light') {
        this.flashAge += dt;
        const flash = Math.exp(-this.flashAge * 3.2);
        this.lightFlash.strength.value = flash;
        this.lightSource.flash.value = flash;
        for (const layer of this.lightLayers) layer.flash.value = flash;
      }
    }
    this.frame++;
    this.renderer.render(this.scene, this.camera);
  }

  private schedule(): void {
    if (!this.ready) return;
    this.renderer.setAnimationLoop(this.visible && this.motion ? () => this.tick() : null);
    if (this.visible && !this.motion) this.renderer.render(this.scene, this.camera);
  }

  private positionLayer(layer: ReturnType<typeof createWaterLayer> | ReturnType<typeof createLightLayer>, target: VfxTarget | undefined, visible: boolean): void {
    layer.mesh.visible = visible && !!target;
    if (!target) return;
    layer.mesh.scale.set(target.width, target.height, 1);
    layer.mesh.position.x = target.x + target.width / 2;
    layer.mesh.position.y = target.y + target.height / 2;
    layer.size.value.set(target.width, target.height);
    layer.radius.value = Math.min(Math.max(0, target.radius), Math.min(target.width, target.height) / 2);
    if ('origin' in layer) layer.origin.value.set(target.x, target.y);
  }

  private positionFire(layer: ReturnType<typeof createFireLayer>, target: VfxTarget | undefined, visible: boolean): void {
    layer.fire.visible = visible && !!target;
    layer.smoke.visible = visible && !!target;
    if (!target) return;
    const width = target.width + 200;
    const height = target.height + 245;
    layer.size.value.set(width, height);
    layer.anchorSize.value.set(target.width, target.height);
    const centerX = target.x + target.width / 2;
    const centerY = target.y + target.height / 2 - 88;
    for (const mesh of [layer.fire, layer.smoke]) {
      mesh.scale.set(width, height, 1);
      mesh.position.x = centerX;
      mesh.position.y = centerY;
    }
  }

  private positionDrips(layer: ReturnType<typeof createWaterDrips>, target: VfxTarget | undefined, visible: boolean): void {
    layer.mesh.visible = visible && !!target;
    if (!target) return;
    const width = target.width + 32;
    const height = target.height + 100;
    layer.size.value.set(width, height);
    layer.anchorSize.value.set(target.width, target.height);
    layer.mesh.scale.set(width, height, 1);
    layer.mesh.position.x = target.x + target.width / 2;
    layer.mesh.position.y = target.y + target.height / 2 + 25;
  }

  private moveLight(x: number, y: number): void {
    this.lightSource.mesh.position.x = x;
    this.lightSource.mesh.position.y = y;
    for (const layer of this.lightLayers) layer.source.value.set(x, y);
  }

  private emitParticle(kind: 'ember' | 'ash' | 'drop', x: number, y: number, targetIndex?: number): void {
    const list = kind === 'ember' ? this.embers : kind === 'ash' ? this.ash : this.drops;
    const capacity = kind === 'ember' ? 150 : kind === 'ash' ? 120 : 180;
    if (list.length >= capacity) list.shift();
    const spread = kind === 'drop' ? 7 : kind === 'ash' ? 18 : 8;
    list.push({
      x: x + (Math.random() - 0.5) * spread,
      y: y + (Math.random() - 0.5) * spread,
      vx: (Math.random() - 0.5) * (kind === 'ember' ? 125 : kind === 'ash' ? 145 : 390),
      vy: -(kind === 'ember' ? 70 + Math.random() * 130 : kind === 'ash' ? 55 + Math.random() * 105 : 110 + Math.random() * 200),
      life: 0,
      duration: kind === 'ember' ? 0.5 + Math.random() * 0.9 : kind === 'ash' ? 1.2 + Math.random() * 1.3 : 1.5,
      targetIndex, landY: kind === 'drop' ? y : undefined,
    });
  }

  private updateParticles(dt: number): void {
    const update = (list: Particle[], mesh: THREE.InstancedMesh, kind: 'ember' | 'ash' | 'drop') => {
      for (let index = list.length - 1; index >= 0; index--) {
        const particle = list[index];
        particle.life += dt;
        if (particle.life >= particle.duration) { list.splice(index, 1); continue; }
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        particle.vx += kind === 'drop' ? 0 : Math.sin(this.time.value * 3 + index) * 13 * dt;
        particle.vy += (kind === 'ember' ? 25 : kind === 'ash' ? 4 : 270) * dt;
        if (kind === 'drop' && particle.life > 0.2 && particle.landY !== undefined && particle.y >= particle.landY) {
          const target = this.targets[particle.targetIndex ?? -1];
          const impact = this.waterLayers[particle.targetIndex ?? -1]?.impacts[this.impactIndex++ % 4];
          if (target && particle.x >= target.x && particle.x <= target.x + target.width) {
            impact?.value.set(particle.x - target.x, particle.y - target.y, this.time.value, 0.25);
          }
          list.splice(index, 1);
        }
      }
      mesh.count = list.length;
      list.forEach((particle, index) => {
        const fade = 1 - particle.life / particle.duration;
        const size = kind === 'ember' ? 5.2 : kind === 'ash' ? 6.4 : 8.5;
        this.particleMatrix.makeScale(size, size, 1);
        this.particleMatrix.setPosition(particle.x, particle.y, 0);
        mesh.setMatrixAt(index, this.particleMatrix);
        this.particleColor.setRGB(
          kind === 'ember' ? fade : kind === 'ash' ? fade * 0.74 : fade * 0.72,
          kind === 'ember' ? fade * (0.35 + particle.life / particle.duration * 0.38) : kind === 'ash' ? fade * 0.76 : fade * 0.97,
          kind === 'ember' ? fade * 0.1 : kind === 'ash' ? fade * 0.72 : fade,
        );
        mesh.setColorAt(index, this.particleColor);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    };
    update(this.embers, this.emberSprites, 'ember');
    update(this.ash, this.ashSprites, 'ash');
    update(this.drops, this.dropSprites, 'drop');
  }
}

interface Particle { x: number; y: number; vx: number; vy: number; life: number; duration: number; targetIndex?: number; landY?: number }

function makeParticleTexture(): THREE.DataTexture {
  const side = 32;
  const pixels = new Uint8Array(side * side * 4);
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const dx = (x + 0.5 - side / 2) / (side / 2);
      const dy = (y + 0.5 - side / 2) / (side / 2);
      const alpha = Math.pow(Math.max(0, 1 - dx * dx - dy * dy), 2);
      const offset = (y * side + x) * 4;
      pixels[offset] = 255;
      pixels[offset + 1] = 255;
      pixels[offset + 2] = 255;
      pixels[offset + 3] = Math.round(alpha * 255);
    }
  }
  const texture = new THREE.DataTexture(pixels, side, side, THREE.RGBAFormat);
  texture.needsUpdate = true;
  return texture;
}
