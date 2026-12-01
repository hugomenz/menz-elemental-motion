import type { VfxPreset } from '@hugomenz/elemental-motion';

export type CodeTab = 'ts' | 'html' | 'scss';

export const CODE_TABS: ReadonlyArray<{ id: CodeTab; label: string }> = [
  { id: 'ts', label: 'example.ts' },
  { id: 'html', label: 'example.html' },
  { id: 'scss', label: 'example.scss' },
];

const HTML = `<em-vfx-stage [effect]="effect">
  <button type="button" emVfxAnchor="button">Activate</button>

  <label>
    <input type="checkbox" emVfxAnchor="checkbox"> Enabled
  </label>

  <fieldset>
    <legend>Mode</legend>
    <label><input type="radio" name="mode" emVfxAnchor="radio" checked> A</label>
    <label><input type="radio" name="mode" emVfxAnchor="radio"> B</label>
  </fieldset>
</em-vfx-stage>`;

const SCSS = `/* Optional layout constraint. The VFX needs no SCSS. */
em-vfx-stage {
  max-width: 48rem;
}`;

export function usageCode(tab: CodeTab, effect: VfxPreset): string {
  if (tab === 'html') return HTML;
  if (tab === 'scss') return SCSS;
  return `import { Component } from '@angular/core';
import {
  EmVfxAnchorDirective,
  EmVfxStageComponent,
  type VfxPreset,
} from '@hugomenz/elemental-motion';

@Component({
  selector: 'app-example',
  standalone: true,
  imports: [EmVfxAnchorDirective, EmVfxStageComponent],
  templateUrl: './example.html',
  styleUrl: './example.scss',
})
export class Example {
  effect: VfxPreset = '${effect}';
}`;
}
