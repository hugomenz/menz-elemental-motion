import { Component, OnDestroy, computed, signal } from '@angular/core';
import {
  EmButtonDirective,
  EmDotsComponent,
  EmProgressComponent,
  EmSceneComponent,
  EmSpinnerComponent,
  EmSurfaceComponent,
  EmThemeDirective,
  type ElementalElement,
} from '@hugomenz/elemental-motion';

const ELEMENTS: ReadonlyArray<{ id: ElementalElement; name: string; motion: string; color: string }> = [
  { id: 'light', name: 'Light', motion: 'Radiance', color: '#efd087' },
  { id: 'fire', name: 'Fire', motion: 'Combustion', color: '#f67a55' },
  { id: 'water', name: 'Water', motion: 'Current', color: '#62b8e3' },
  { id: 'ice', name: 'Ice', motion: 'Crystallization', color: '#b5e3ee' },
  { id: 'electric', name: 'Electric', motion: 'Discharge', color: '#ad9ff5' },
  { id: 'nature', name: 'Nature', motion: 'Growth', color: '#9acb85' },
  { id: 'metal', name: 'Metal', motion: 'Reflection', color: '#b8c2c7' },
];

type Layer = 'edge' | 'shadow' | 'motion';
type RunState = 'ready' | 'loading' | 'complete' | 'error';

@Component({
  selector: 'app-root',
  imports: [EmButtonDirective, EmDotsComponent, EmProgressComponent, EmSceneComponent, EmSpinnerComponent, EmSurfaceComponent, EmThemeDirective],
  templateUrl: './app.html',
})
export class App implements OnDestroy {
  readonly elements = ELEMENTS;
  readonly element = signal<ElementalElement>('light');
  readonly edge = signal(true);
  readonly shadow = signal(true);
  readonly motion = signal(true);
  readonly state = signal<RunState>('ready');
  readonly copyMessage = signal('');
  readonly selected = computed(() => ELEMENTS.find((item) => item.id === this.element())!);
  readonly stateText = computed(() => ({
    ready: '',
    loading: 'Running a local preview…',
    complete: 'Preview complete',
    error: 'Preview failed. Run it again.',
  })[this.state()]);
  readonly snippet = computed(() => `<section emTheme="${this.element()}" [emEdge]="${this.edge()}" [emShadow]="${this.shadow()}" [emMotion]="${this.motion()}">
  <em-surface><em-scene element="${this.element()}" />...</em-surface>
  <button emButton type="button">Run sample</button>
  <em-spinner label="Loading" />
  <em-dots label="Loading" />
  <em-progress label="Loading" />
</section>`);

  private timer?: ReturnType<typeof setTimeout>;
  private readonly onHistoryChange = () => this.readUrl();

  constructor() {
    window.addEventListener('popstate', this.onHistoryChange);
    this.readUrl();
  }

  ngOnDestroy(): void {
    clearTimeout(this.timer);
    window.removeEventListener('popstate', this.onHistoryChange);
  }

  select(id: ElementalElement): void {
    this.element.set(id);
    this.state.set('ready');
    clearTimeout(this.timer);
    this.writeUrl();
  }

  setLayer(layer: Layer, event: Event): void {
    const enabled = (event.target as HTMLInputElement).checked;
    if (layer === 'edge') this.edge.set(enabled);
    if (layer === 'shadow') this.shadow.set(enabled);
    if (layer === 'motion') this.motion.set(enabled);
    this.writeUrl();
  }

  run(): void {
    clearTimeout(this.timer);
    this.state.set('loading');
    this.timer = setTimeout(() => this.state.set('complete'), 1300);
  }

  fail(): void {
    clearTimeout(this.timer);
    this.state.set('error');
  }

  async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.snippet());
      this.copyMessage.set('Copied');
    } catch {
      this.copyMessage.set('Copy unavailable. Select the code above.');
    }
  }

  private readUrl(): void {
    const params = new URLSearchParams(location.search);
    const requested = params.get('element');
    const match = ELEMENTS.find((item) => item.id === requested);
    this.element.set(match?.id ?? 'light');
    this.edge.set(params.get('edge') !== 'off');
    this.shadow.set(params.get('shadow') !== 'off');
    this.motion.set(params.get('motion') !== 'off');
    this.state.set('ready');
    clearTimeout(this.timer);
  }

  private writeUrl(): void {
    const params = new URLSearchParams();
    params.set('element', this.element());
    if (!this.edge()) params.set('edge', 'off');
    if (!this.shadow()) params.set('shadow', 'off');
    if (!this.motion()) params.set('motion', 'off');
    history.pushState(null, '', `${location.pathname}?${params}`);
  }
}
