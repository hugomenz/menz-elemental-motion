import { Component, OnDestroy, computed, signal } from '@angular/core';
import { EmVfxAnchorDirective, EmVfxStageComponent, type ElementalElement, type VfxPreset } from '@hugomenz/elemental-motion';
import { CODE_TABS, usageCode, type CodeTab } from './usage-snippets';

const ELEMENTS: ReadonlyArray<{ id: ElementalElement; name: string; ready: boolean }> = [
  { id: 'fire', name: 'Fire', ready: true },
  { id: 'water', name: 'Water', ready: true },
  { id: 'light', name: 'Light', ready: true },
  { id: 'ice', name: 'Ice', ready: false },
  { id: 'electric', name: 'Electric', ready: false },
  { id: 'nature', name: 'Nature', ready: false },
  { id: 'metal', name: 'Metal', ready: false },
];

@Component({ selector: 'app-root', imports: [EmVfxAnchorDirective, EmVfxStageComponent], templateUrl: './app.html' })
export class App implements OnDestroy {
  readonly elements = ELEMENTS;
  readonly codeTabs = CODE_TABS;
  readonly element = signal<ElementalElement>('fire');
  readonly codeTab = signal<CodeTab>('ts');
  readonly copyStatus = signal('');
  readonly motion = signal(true);
  readonly intensity = signal(0.8);
  readonly forceWebGL = signal(false);
  readonly debug = signal(false);
  readonly activations = signal(0);
  readonly enabled = signal(false);
  readonly selection = signal<'a' | 'b'>('a');
  readonly message = signal('');
  readonly recording = signal(false);
  readonly recordingUrl = signal<string | null>(null);
  readonly recordingName = signal('');
  readonly preset = computed<VfxPreset | null>(() => {
    const element = this.element();
    return element === 'fire' || element === 'water' || element === 'light' ? element : null;
  });
  readonly code = computed(() => usageCode(this.codeTab(), this.preset() ?? 'fire'));
  private readonly onHistoryChange = () => this.readUrl();

  constructor() {
    window.addEventListener('popstate', this.onHistoryChange);
    this.readUrl();
  }

  ngOnDestroy(): void {
    window.removeEventListener('popstate', this.onHistoryChange);
    if (this.recordingUrl()) URL.revokeObjectURL(this.recordingUrl()!);
  }

  select(id: ElementalElement): void {
    if (this.element() === id) return;
    this.element.set(id);
    this.message.set('');
    this.writeUrl();
  }

  setMotion(event: Event): void {
    this.motion.set((event.target as HTMLInputElement).checked);
    this.writeUrl(true);
  }

  setIntensity(event: Event): void {
    this.intensity.set(Number((event.target as HTMLInputElement).value));
    this.writeUrl(true);
  }

  setBackend(event: Event): void {
    this.forceWebGL.set((event.target as HTMLSelectElement).value === 'webgl2');
    this.writeUrl(true);
    window.location.reload();
  }

  activate(): void {
    this.activations.update((value) => value + 1);
    this.message.set(`Button activated ${this.activations()} ${this.activations() === 1 ? 'time' : 'times'}.`);
  }

  setEnabled(event: Event): void {
    this.enabled.set((event.target as HTMLInputElement).checked);
    this.message.set(this.enabled() ? 'Checkbox checked.' : 'Checkbox unchecked.');
  }

  setSelection(value: 'a' | 'b'): void {
    this.selection.set(value);
    this.message.set(`Radio option ${value.toUpperCase()} selected.`);
  }

  selectCodeTab(tab: CodeTab): void {
    if (this.codeTab() === tab) return;
    this.codeTab.set(tab);
    this.copyStatus.set('');
    this.writeUrl();
  }

  onCodeTabKeydown(event: KeyboardEvent, tab: CodeTab): void {
    const current = CODE_TABS.findIndex((item) => item.id === tab);
    let next = current;
    if (event.key === 'ArrowRight') next = (current + 1) % CODE_TABS.length;
    else if (event.key === 'ArrowLeft') next = (current - 1 + CODE_TABS.length) % CODE_TABS.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = CODE_TABS.length - 1;
    else return;
    event.preventDefault();
    this.selectCodeTab(CODE_TABS[next].id);
    (event.currentTarget as HTMLElement).parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  }

  async copyCode(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.code());
      this.copyStatus.set(`Copied ${this.codeTab().toUpperCase()}.`);
    } catch {
      this.copyStatus.set('Copy unavailable. Select the code to copy it.');
    }
  }

  record(stage: EmVfxStageComponent): void {
    if (this.recording() || stage.backend() === 'static' || stage.backend() === 'initializing') return;
    if (this.recordingUrl()) URL.revokeObjectURL(this.recordingUrl()!);
    this.recordingUrl.set(null);
    const recordedElement = this.element();
    const stream = stage.canvas.nativeElement.captureStream(30);
    const type = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType: type });
    const chunks: BlobPart[] = [];
    recorder.addEventListener('dataavailable', (event) => { if (event.data.size) chunks.push(event.data); });
    recorder.addEventListener('stop', () => {
      stream.getTracks().forEach((track) => track.stop());
      const url = URL.createObjectURL(new Blob(chunks, { type }));
      this.recordingName.set(`elemental-${recordedElement}-canvas.webm`);
      this.recordingUrl.set(url);
      this.recording.set(false);
    });
    this.recording.set(true);
    recorder.start();
    window.setTimeout(() => { if (recorder.state === 'recording') recorder.stop(); }, 12_000);
  }

  capture(stage: EmVfxStageComponent): void {
    const link = document.createElement('a');
    link.href = stage.canvas.nativeElement.toDataURL('image/png');
    link.download = `elemental-${this.element()}-canvas.png`;
    link.click();
  }

  private readUrl(): void {
    const params = new URLSearchParams(location.search);
    this.element.set(ELEMENTS.find((item) => item.id === params.get('element'))?.id ?? 'fire');
    this.codeTab.set(CODE_TABS.find((item) => item.id === params.get('code'))?.id ?? 'ts');
    this.motion.set(params.get('motion') !== 'off');
    const intensity = Number(params.get('intensity'));
    this.intensity.set(params.has('intensity') && Number.isFinite(intensity) ? Math.min(1, Math.max(0, intensity)) : 0.8);
    this.forceWebGL.set(params.get('backend') === 'webgl2');
    this.debug.set(params.get('debug') === '1');
    this.message.set('');
    this.copyStatus.set('');
  }

  private writeUrl(replace = false): void {
    const params = new URLSearchParams();
    params.set('element', this.element());
    if (this.codeTab() !== 'ts') params.set('code', this.codeTab());
    if (!this.motion()) params.set('motion', 'off');
    if (this.intensity() !== 0.8) params.set('intensity', String(this.intensity()));
    if (this.forceWebGL()) params.set('backend', 'webgl2');
    if (this.debug()) params.set('debug', '1');
    history[replace ? 'replaceState' : 'pushState'](null, '', `${location.pathname}?${params}`);
  }
}
