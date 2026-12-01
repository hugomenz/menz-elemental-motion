# Elemental Motion Angular package

Experimental real-time GPU VFX for native Angular controls. The review scope is fire, water and light. The four other element identifiers and the previous SVG/CSS exports remain for compatibility; they are not GPU presets. Visual approval and npm publication are pending.

```ts
import { EmVfxAnchorDirective, EmVfxStageComponent } from '@hugomenz/elemental-motion';

@Component({
  imports: [EmVfxAnchorDirective, EmVfxStageComponent],
  template: `
    <em-vfx-stage effect="water" [motion]="true" [intensity]="0.8">
      <section emVfxAnchor="surface">Water surface</section>
      <button type="button" emVfxAnchor="button" (click)="run()">Run</button>
    </em-vfx-stage>
  `,
})
export class Example {}
```

Give the stage an explicit size and position projected controls with your own layout. One transparent renderer serves the stage; the canvas does not receive pointer events. The GPU material is an explicit proxy for the projected surface and does not capture or light arbitrary DOM. The stage reports `backend` and `error` signals. It uses Three.js `0.187.0`, with WebGPU first and a tested WebGL2 backend. Static native controls remain usable if initialization fails. Motion pauses under `prefers-reduced-motion` or `[motion]="false"`.

The package has Angular 21 and Three.js peer dependencies. It is a local review build, not a published npm release. The previous `styles.css` asset belongs only to the legacy CSS/SVG components and is not required for `em-vfx-stage`.
