import * as THREE from 'three/webgpu';
import { abs, color, exp, float, length, max, min, mix, mx_noise_float, smoothstep, uniform, uv, vec2, vec3 } from 'three/tsl';
import type { VfxBackend, VfxPreset, VfxTargetKind } from './vfx-stage';
import { createLightLayer, createLightSource, createWaterLayer } from './materials';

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
  private readonly size = uniform(new THREE.Vector2(1, 1));
  private readonly anchorSize = uniform(new THREE.Vector2(1, 1));
  private readonly time = uniform(0);
  private readonly hover = uniform(0);
  private readonly hoverX = uniform(0);
  private readonly burst = uniform(0);
  private readonly burstX = uniform(0);
  private readonly intensity = uniform(0.8);
  private readonly fire: THREE.Mesh;
  private readonly smoke: THREE.Mesh;
  private readonly backing: THREE.Mesh;
  private readonly materials: THREE.Material[] = [];
  private readonly waterLayers: ReturnType<typeof createWaterLayer>[] = [];
  private readonly lightLayers: ReturnType<typeof createLightLayer>[] = [];
  private readonly lightSource = createLightSource(this.quad);
  private readonly emberGeometry = new THREE.BufferGeometry();
  private readonly ashGeometry = new THREE.BufferGeometry();
  private readonly emberPositions = new Float32Array(150 * 3);
  private readonly emberColors = new Float32Array(150 * 3);
  private readonly ashPositions = new Float32Array(90 * 3);
  private readonly ashColors = new Float32Array(90 * 3);
  private readonly dropGeometry = new THREE.BufferGeometry();
  private readonly dropPositions = new Float32Array(100 * 3);
  private readonly dropColors = new Float32Array(100 * 3);
  private readonly embers: Particle[] = [];
  private readonly ash: Particle[] = [];
  private readonly drops: Particle[] = [];
  private readonly emberPoints: THREE.Points;
  private readonly ashPoints: THREE.Points;
  private readonly dropPoints: THREE.Points;
  private targets: VfxTarget[] = [];
  private effect: VfxPreset = 'fire';
  private motion = true;
  private visible = true;
  private ready = false;
  private frame = 0;
  private lastFrame = 0;
  private burstAge = 100;
  private width = 1;
  private height = 1;
  private particleClock = 0;
  private waterMoveClock = 0;
  private impactIndex = 0;

  constructor(canvas: HTMLCanvasElement, forceWebGL: boolean) {
    this.renderer = new THREE.WebGPURenderer({ canvas, alpha: true, antialias: true, forceWebGL });
    this.renderer.setClearColor(0x000000, 0);
    this.camera.position.z = 5;

    const p = uv().mul(this.size).sub(this.size.mul(0.5));
    const half = this.anchorSize.mul(0.5);
    const radius = float(12);
    const q = abs(p).sub(half.sub(radius));
    const signedDistance = length(max(q, vec2(0, 0))).add(min(max(q.x, q.y), 0)).sub(radius);

    const backingMaterial = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
    backingMaterial.colorNode = color(0x202323);
    backingMaterial.opacityNode = smoothstep(1.5, -1.5, signedDistance).mul(0.97);
    this.backing = new THREE.Mesh(this.quad, backingMaterial);
    this.backing.position.z = -0.5;
    this.scene.add(this.backing);
    this.materials.push(backingMaterial);

    const n1 = mx_noise_float(vec3(p.x.mul(0.045), p.y.mul(0.032).sub(this.time.mul(1.7)), this.time.mul(0.63)));
    const n2 = mx_noise_float(vec3(p.x.mul(0.11).add(9), p.y.mul(0.075).sub(this.time.mul(2.5)), this.time.mul(1.13)));
    const turbulence = n1.mul(0.72).add(n2.mul(0.28));
    // The orthographic stage uses CSS-style downward Y; shader updraft is negative Y.
    const rise = p.y.mul(-1).sub(half.y);
    const xDrift = p.x.add(turbulence.mul(21));
    const hoverLocal = exp(abs(p.x.sub(this.hoverX)).mul(-0.027)).mul(this.hover);
    const burstLocal = exp(abs(p.x.sub(this.burstX)).mul(-0.034)).mul(this.burst);
    const flameHeight = float(42).add(n1.mul(23)).add(n2.mul(13)).add(hoverLocal.mul(27)).add(burstLocal.mul(55));
    const plume = smoothstep(-8, 8, rise)
      .mul(smoothstep(flameHeight.add(9), flameHeight.sub(12), rise))
      .mul(smoothstep(half.x.add(22), half.x.sub(10), abs(xDrift)))
      .mul(smoothstep(-0.65, 0.18, turbulence));
    const edge = smoothstep(-3, 5, signedDistance)
      .mul(smoothstep(25, 0, signedDistance))
      .mul(smoothstep(-0.9, 0.4, turbulence));
    const heat = plume.add(edge.mul(0.72)).clamp(0, 1).mul(this.intensity);
    const core = smoothstep(0.12, 0.59, heat).mul(smoothstep(31, -8, rise));
    const whiteCore = smoothstep(0.66, 0.92, heat).mul(smoothstep(9, -6, rise));
    const fireMaterial = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    fireMaterial.colorNode = mix(mix(color(0xb8280e), color(0xf3631c), heat), color(0xffdc91), core).add(color(0xfff2d1).mul(whiteCore.mul(0.42)));
    fireMaterial.opacityNode = heat.mul(0.88);
    this.fire = new THREE.Mesh(this.quad, fireMaterial);
    this.fire.position.z = 0.1;
    this.scene.add(this.fire);
    this.materials.push(fireMaterial);

    const smokeNoise = mx_noise_float(vec3(p.x.mul(0.027).add(13), p.y.mul(0.019).sub(this.time.mul(0.4)), this.time.mul(0.18)));
    const smokeRise = rise.sub(15);
    const smokeMask = smoothstep(-10, 25, smokeRise)
      .mul(smoothstep(160, 45, smokeRise))
      .mul(smoothstep(half.x.add(73), half.x.sub(7), abs(p.x.add(smokeNoise.mul(32)))))
      .mul(smoothstep(-0.1, 0.55, smokeNoise));
    const smokeMaterial = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
    smokeMaterial.colorNode = mix(color(0x343a39), color(0xa6a7a0), smokeNoise.mul(0.5).add(0.5));
    smokeMaterial.opacityNode = smokeMask.mul(0.43).mul(this.intensity);
    this.smoke = new THREE.Mesh(this.quad, smokeMaterial);
    this.smoke.position.z = 0.2;
    this.scene.add(this.smoke);
    this.materials.push(smokeMaterial);

    for (let index = 0; index < 3; index++) {
      const water = createWaterLayer(this.quad);
      water.mesh.position.z = -0.2;
      water.mesh.visible = false;
      this.waterLayers.push(water);
      this.scene.add(water.mesh);
      this.materials.push(water.material);

      const light = createLightLayer(this.quad, [0x88877a, 0x4c676b, 0x555853][index]);
      light.mesh.position.z = -0.1;
      light.mesh.visible = false;
      this.lightLayers.push(light);
      this.scene.add(light.mesh);
      this.materials.push(light.material);
    }
    this.lightSource.mesh.visible = false;
    this.scene.add(this.lightSource.mesh);
    this.materials.push(this.lightSource.material);

    this.emberGeometry.setAttribute('position', new THREE.BufferAttribute(this.emberPositions, 3).setUsage(THREE.DynamicDrawUsage));
    this.emberGeometry.setAttribute('color', new THREE.BufferAttribute(this.emberColors, 3).setUsage(THREE.DynamicDrawUsage));
    this.ashGeometry.setAttribute('position', new THREE.BufferAttribute(this.ashPositions, 3).setUsage(THREE.DynamicDrawUsage));
    this.ashGeometry.setAttribute('color', new THREE.BufferAttribute(this.ashColors, 3).setUsage(THREE.DynamicDrawUsage));
    this.dropGeometry.setAttribute('position', new THREE.BufferAttribute(this.dropPositions, 3).setUsage(THREE.DynamicDrawUsage));
    this.dropGeometry.setAttribute('color', new THREE.BufferAttribute(this.dropColors, 3).setUsage(THREE.DynamicDrawUsage));
    const emberMaterial = new THREE.PointsMaterial({ size: 4.5, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, sizeAttenuation: false });
    const ashMaterial = new THREE.PointsMaterial({ size: 2, vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, sizeAttenuation: false });
    this.emberPoints = new THREE.Points(this.emberGeometry, emberMaterial);
    this.ashPoints = new THREE.Points(this.ashGeometry, ashMaterial);
    const dropMaterial = new THREE.PointsMaterial({ size: 4, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, sizeAttenuation: false });
    this.dropPoints = new THREE.Points(this.dropGeometry, dropMaterial);
    // Positions move across the stage after geometry creation; its initial bounds are stale.
    this.emberPoints.frustumCulled = false;
    this.ashPoints.frustumCulled = false;
    this.dropPoints.frustumCulled = false;
    this.emberPoints.position.z = 0.5;
    this.ashPoints.position.z = 0.6;
    this.dropPoints.position.z = 0.6;
    this.scene.add(this.emberPoints, this.ashPoints, this.dropPoints);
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
    for (const layer of this.lightLayers) layer.intensity.value = this.intensity.value;
    this.lightSource.intensity.value = this.intensity.value;
    this.schedule();
  }

  setMotion(enabled: boolean): void {
    this.motion = enabled;
    if (!enabled) {
      this.hover.value = 0;
      this.burst.value = 0;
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
    const target = this.targets.find((candidate) => candidate.element === input.element);
    if (!target) return;
    if (this.effect === 'fire' && target.kind === 'button') {
      if (input.type === 'enter' || input.type === 'move') {
        this.hover.value = 1;
        this.hoverX.value = input.x - target.width / 2;
      }
      if (input.type === 'leave') this.hover.value = 0;
      if (input.type === 'activate') {
        this.burstAge = 0;
        this.burstX.value = input.x - target.width / 2;
        for (let index = 0; index < 28; index++) this.emitParticle('ember', target.x + input.x, target.y + input.y);
        for (let index = 0; index < 13; index++) this.emitParticle('ash', target.x + input.x, target.y + input.y);
      }
    }
    if (this.effect === 'water') {
      if (input.type === 'activate' || (input.type === 'move' && input.buttons > 0 && this.time.value - this.waterMoveClock > 0.08)) {
        if (input.type === 'move') this.waterMoveClock = this.time.value;
        const layer = this.waterLayers[this.targets.indexOf(target)];
        const impact = layer?.impacts[this.impactIndex++ % 4];
        impact?.value.set(input.x, input.y, this.time.value, input.type === 'move' ? 0.32 : 1);
        if (input.type === 'activate') for (let index = 0; index < 19; index++) this.emitParticle('drop', target.x + input.x, target.y + input.y, this.targets.indexOf(target));
      }
    }
    if (this.effect === 'light' && input.type === 'activate') {
      this.moveLight(target.x + input.x, target.y + input.y);
      for (const layer of this.lightLayers) layer.pulseTime.value = this.time.value;
    }
  }

  async dispose(): Promise<void> {
    this.renderer.setAnimationLoop(null);
    this.scene.clear();
    for (const material of this.materials) material.dispose();
    this.quad.dispose();
    this.emberGeometry.dispose();
    this.ashGeometry.dispose();
    this.dropGeometry.dispose();
    await this.renderer.dispose();
  }

  private syncMeshes(): void {
    const button = this.targets.find((target) => target.kind === 'button');
    const active = this.effect === 'fire' && !!button;
    this.backing.visible = active;
    this.fire.visible = active;
    this.smoke.visible = active;
    this.emberPoints.visible = active && this.motion;
    this.ashPoints.visible = active && this.motion;
    this.dropPoints.visible = this.effect === 'water' && this.motion;
    this.waterLayers.forEach((layer, index) => this.positionLayer(layer, this.targets[index], this.effect === 'water'));
    this.lightLayers.forEach((layer, index) => this.positionLayer(layer, this.targets[index], this.effect === 'light'));
    this.lightSource.mesh.visible = this.effect === 'light';
    if (this.effect === 'light' && this.lightSource.mesh.position.x === 0) this.moveLight(this.width / 2, this.height / 2);
    if (!button) return;
    const padX = 56;
    const padTop = 175;
    const padBottom = 38;
    const w = button.width + padX * 2;
    const h = button.height + padTop + padBottom;
    this.size.value.set(w, h);
    this.anchorSize.value.set(button.width, button.height);
    const cx = button.x + button.width / 2;
    const cy = button.y + button.height / 2;
    for (const mesh of [this.backing, this.fire, this.smoke]) {
      mesh.scale.set(w, h, 1);
      mesh.position.x = cx;
      mesh.position.y = cy;
    }
  }

  private tick(): void {
    if (!this.visible) return;
    const now = performance.now() / 1000;
    const dt = Math.min(0.05, Math.max(0, now - this.lastFrame));
    this.lastFrame = now;
    if (this.motion) {
      this.time.value += dt;
      for (const layer of this.waterLayers) layer.time.value = this.time.value;
      for (const layer of this.lightLayers) layer.time.value = this.time.value;
      this.burstAge += dt;
      this.burst.value = Math.max(0, 1 - this.burstAge / 0.8);
      if (this.effect === 'fire') {
        this.particleClock += dt * (25 + this.intensity.value * 35);
        while (this.particleClock >= 1) {
          this.particleClock -= 1;
          const button = this.targets.find((target) => target.kind === 'button');
          if (button) this.emitParticle(Math.random() < 0.72 ? 'ember' : 'ash', button.x + Math.random() * button.width, button.y);
        }
        this.updateParticles(dt);
      }
      if (this.effect === 'water') this.updateParticles(dt);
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
    if ('origin' in layer) layer.origin.value.set(target.x, target.y);
  }

  private moveLight(x: number, y: number): void {
    this.lightSource.mesh.position.x = x;
    this.lightSource.mesh.position.y = y;
    for (const layer of this.lightLayers) layer.source.value.set(x, y);
  }

  private emitParticle(kind: 'ember' | 'ash' | 'drop', x: number, y: number, targetIndex?: number): void {
    const list = kind === 'ember' ? this.embers : kind === 'ash' ? this.ash : this.drops;
    const capacity = kind === 'ember' ? 150 : kind === 'ash' ? 90 : 100;
    if (list.length >= capacity) list.shift();
    list.push({ x, y, vx: (Math.random() - 0.5) * (kind === 'ember' ? 65 : kind === 'ash' ? 28 : 185), vy: -(kind === 'ember' ? 65 + Math.random() * 110 : kind === 'ash' ? 28 + Math.random() * 45 : 85 + Math.random() * 125), life: 0, duration: kind === 'ember' ? 0.5 + Math.random() * 0.9 : kind === 'ash' ? 1.2 + Math.random() * 1.5 : 1.5, targetIndex, landY: kind === 'drop' ? y : undefined });
  }

  private updateParticles(dt: number): void {
    const update = (list: Particle[], positions: Float32Array, colors: Float32Array, kind: 'ember' | 'ash' | 'drop', geometry: THREE.BufferGeometry) => {
      for (let index = list.length - 1; index >= 0; index--) {
        const particle = list[index];
        particle.life += dt;
        if (particle.life >= particle.duration) { list.splice(index, 1); continue; }
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        particle.vx += kind === 'drop' ? 0 : Math.sin(this.time.value * 3 + index) * 13 * dt;
        particle.vy += (kind === 'ember' ? 25 : kind === 'ash' ? 4 : 380) * dt;
        if (kind === 'drop' && particle.life > 0.2 && particle.landY !== undefined && particle.y >= particle.landY) {
          const target = this.targets[particle.targetIndex ?? -1];
          const impact = this.waterLayers[particle.targetIndex ?? -1]?.impacts[this.impactIndex++ % 4];
          if (target && particle.x >= target.x && particle.x <= target.x + target.width) {
            impact?.value.set(particle.x - target.x, particle.y - target.y, this.time.value, 0.25);
          }
          list.splice(index, 1);
        }
      }
      positions.fill(-10000);
      colors.fill(0);
      list.forEach((particle, index) => {
        const offset = index * 3;
        const fade = 1 - particle.life / particle.duration;
        positions[offset] = particle.x;
        positions[offset + 1] = particle.y;
        positions[offset + 2] = 0;
        colors[offset] = kind === 'ember' ? fade : kind === 'ash' ? fade * 0.46 : fade * 0.54;
        colors[offset + 1] = kind === 'ember' ? fade * (0.32 + particle.life / particle.duration * 0.4) : kind === 'ash' ? fade * 0.49 : fade * 0.87;
        colors[offset + 2] = kind === 'ember' ? fade * 0.08 : kind === 'ash' ? fade * 0.47 : fade;
      });
      geometry.attributes['position'].needsUpdate = true;
      geometry.attributes['color'].needsUpdate = true;
    };
    update(this.embers, this.emberPositions, this.emberColors, 'ember', this.emberGeometry);
    update(this.ash, this.ashPositions, this.ashColors, 'ash', this.ashGeometry);
    update(this.drops, this.dropPositions, this.dropColors, 'drop', this.dropGeometry);
  }
}

interface Particle { x: number; y: number; vx: number; vy: number; life: number; duration: number; targetIndex?: number; landY?: number }
