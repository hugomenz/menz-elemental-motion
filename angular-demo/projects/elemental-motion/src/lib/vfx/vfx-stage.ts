import {
  AfterViewInit,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  Input,
  NgZone,
  OnChanges,
  SimpleChanges,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { ElementalElement } from '../theme';
import type { VfxEngine, VfxTarget, VfxInput } from './vfx-engine';

export type VfxPreset = Extract<ElementalElement, 'fire' | 'water' | 'light'>;
export type VfxBackend = 'initializing' | 'webgpu' | 'webgl2' | 'static';
export type VfxTargetKind = 'button' | 'checkbox' | 'radio' | 'surface';

/** A scoped GPU canvas. Project native HTML controls into this host. */
@Component({
  selector: 'em-vfx-stage',
  template: '<canvas #canvas class="em-vfx-canvas" aria-hidden="true"></canvas><div class="em-vfx-content"><ng-content /></div>',
  styles: [`
    :host {
      box-sizing: border-box;
      display: block;
      min-height: 20rem;
      position: relative;
      isolation: isolate;
    }
    .em-vfx-canvas {
      position: absolute;
      inset: 0;
      z-index: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }
    .em-vfx-content {
      box-sizing: border-box;
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-around;
      gap: 1.25rem;
      min-height: 20rem;
      padding: 9rem 1.25rem 2rem;
      position: relative;
      z-index: 1;
    }
  `],
  host: { 'class': 'em-vfx-stage', '[attr.data-backend]': 'backend()', '(pointermove)': 'stagePointer($event)' },
})
export class EmVfxStageComponent implements AfterViewInit, OnChanges {
  @Input({ required: true }) effect: VfxPreset = 'fire';
  @Input() motion = true;
  @Input() intensity = 0.8;
  @Input() forceWebGL = false;
  @ViewChild('canvas', { static: true }) canvas!: ElementRef<HTMLCanvasElement>;

  readonly backend = signal<VfxBackend>('initializing');
  readonly error = signal('');

  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly targets = new Map<HTMLElement, VfxTargetKind>();
  private engine?: VfxEngine;
  private resizeObserver?: ResizeObserver;
  private intersectionObserver?: IntersectionObserver;
  private media?: MediaQueryList;
  private destroyed = false;
  private visible = true;
  private readonly onGeometryChange = () => this.updateGeometry();
  private readonly onVisibilityChange = () => this.engine?.setVisible(document.visibilityState === 'visible' && this.visible);
  private readonly onMediaChange = () => this.syncMotion();

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.destroyed = true;
      if (typeof window === 'undefined') return;
      this.resizeObserver?.disconnect();
      this.intersectionObserver?.disconnect();
      this.media?.removeEventListener('change', this.onMediaChange);
      window.removeEventListener('resize', this.onGeometryChange);
      window.removeEventListener('scroll', this.onGeometryChange, true);
      document.removeEventListener('visibilitychange', this.onVisibilityChange);
      void this.engine?.dispose().catch(() => undefined);
    });
  }

  ngAfterViewInit(): void {
    if (typeof window === 'undefined') return;
    this.zone.runOutsideAngular(() => {
      this.media = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.media.addEventListener('change', this.onMediaChange);
      this.resizeObserver = new ResizeObserver(this.onGeometryChange);
      this.resizeObserver.observe(this.host.nativeElement);
      for (const element of this.targets.keys()) this.resizeObserver.observe(element);
      this.intersectionObserver = new IntersectionObserver(([entry]) => {
        this.visible = !!entry?.isIntersecting;
        this.onVisibilityChange();
      });
      this.intersectionObserver.observe(this.host.nativeElement);
      window.addEventListener('resize', this.onGeometryChange);
      window.addEventListener('scroll', this.onGeometryChange, true);
      document.addEventListener('visibilitychange', this.onVisibilityChange);
      void this.initialize();
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!this.engine) return;
    if (changes['effect']) this.engine.setEffect(this.effect);
    if (changes['intensity']) this.engine.setIntensity(this.intensity);
    if (changes['motion']) this.syncMotion();
  }

  register(element: HTMLElement, kind: VfxTargetKind): void {
    this.targets.set(element, kind);
    this.resizeObserver?.observe(element);
    this.updateGeometry();
  }

  unregister(element: HTMLElement): void {
    this.targets.delete(element);
    this.resizeObserver?.unobserve(element);
    this.updateGeometry();
  }

  input(element: HTMLElement, type: VfxInput['type'], event?: PointerEvent | MouseEvent): void {
    if (!this.engine || element.matches(':disabled')) return;
    const rect = element.getBoundingClientRect();
    const keyboard = !event || (event instanceof MouseEvent && event.detail === 0);
    const x = keyboard ? rect.width / 2 : Math.max(0, Math.min(rect.width, event.clientX - rect.left));
    const y = keyboard ? rect.height / 2 : Math.max(0, Math.min(rect.height, event.clientY - rect.top));
    this.engine.input({ element, type, x, y, keyboard, buttons: event instanceof PointerEvent ? event.buttons : 0 });
  }

  stagePointer(event: PointerEvent): void {
    const rect = this.host.nativeElement.getBoundingClientRect();
    this.engine?.setLightPointer(event.clientX - rect.left, event.clientY - rect.top);
  }

  private async initialize(): Promise<void> {
    let engine: VfxEngine | undefined;
    try {
      const { VfxEngine } = await import('./vfx-engine');
      if (this.destroyed) return;
      engine = new VfxEngine(this.canvas.nativeElement, this.forceWebGL);
      const backend = await engine.initialize();
      if (this.destroyed) {
        await engine.dispose();
        return;
      }
      this.engine = engine;
      engine.setEffect(this.effect);
      engine.setIntensity(this.intensity);
      this.syncMotion();
      this.updateGeometry();
      engine.setVisible(document.visibilityState === 'visible' && this.visible);
      this.zone.run(() => this.backend.set(backend));
    } catch (error) {
      if (engine) await engine.dispose().catch(() => undefined);
      if (!this.destroyed) this.zone.run(() => {
        this.backend.set('static');
        this.error.set(error instanceof Error ? error.message : 'GPU initialization failed');
      });
    }
  }

  private syncMotion(): void {
    this.engine?.setMotion(this.motion && !this.media?.matches);
  }

  private updateGeometry(): void {
    if (!this.engine) return;
    const stage = this.host.nativeElement.getBoundingClientRect();
    const targets: VfxTarget[] = [];
    for (const [element, kind] of this.targets) {
      const rect = element.getBoundingClientRect();
      targets.push({ element, kind, x: rect.left - stage.left, y: rect.top - stage.top, width: rect.width, height: rect.height, radius: parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0 });
    }
    targets.sort((a, b) => a.kind === b.kind ? 0 : a.kind === 'surface' ? -1 : b.kind === 'surface' ? 1 : 0);
    this.engine.resize(stage.width, stage.height, targets);
  }
}

/** Native event bridge; it never cancels a pointer, click, or keyboard event. */
@Directive({
  selector: '[emVfxAnchor]',
  host: {
    'class': 'em-vfx-anchor',
    '[attr.data-vfx-kind]': 'emVfxAnchor',
    '(pointerenter)': 'forward("enter", $event)',
    '(pointermove)': 'forward("move", $event)',
    '(pointerleave)': 'forward("leave", $event)',
    '(pointerdown)': 'forward("press", $event)',
    '(pointerup)': 'forward("release", $event)',
    '(pointercancel)': 'forward("release", $event)',
    '(click)': 'forward("activate", $event)',
  },
})
export class EmVfxAnchorDirective {
  @Input({ required: true }) emVfxAnchor: VfxTargetKind = 'button';
  private readonly element = inject(ElementRef<HTMLElement>);
  private readonly stage = inject(EmVfxStageComponent);
  private readonly destroyRef = inject(DestroyRef);
  private alive = true;

  constructor() {
    queueMicrotask(() => { if (this.alive) this.stage.register(this.element.nativeElement, this.emVfxAnchor); });
    this.destroyRef.onDestroy(() => {
      this.alive = false;
      this.stage.unregister(this.element.nativeElement);
    });
  }

  forward(type: VfxInput['type'], event: PointerEvent | MouseEvent): void {
    this.stage.input(this.element.nativeElement, type, event);
    if (event instanceof PointerEvent && type === 'move') this.stage.stagePointer(event);
  }
}
