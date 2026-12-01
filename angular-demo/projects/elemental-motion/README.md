# Elemental Motion Angular package

Experimental real-time GPU VFX for native Angular controls. The review scope is fire, water and light. The four other element identifiers and the previous SVG/CSS exports remain for compatibility; they are not GPU presets. Visual approval and npm publication are pending.

```ts
import { EmVfxAnchorDirective, EmVfxStageComponent } from '@hugomenz/elemental-motion';

@Component({
  imports: [EmVfxAnchorDirective, EmVfxStageComponent],
  template: `
    <em-vfx-stage effect="water" [motion]="true" [intensity]="0.8">
      <button type="button" emVfxAnchor="button" (click)="run()">Run</button>
      <label><input type="checkbox" emVfxAnchor="checkbox"> Enabled</label>
    </em-vfx-stage>
  `,
})
export class Example {}
```

The stage has a minimum height and a basic responsive layout with room for effects above projected controls. The VFX needs no SCSS from its consumer. Native controls keep their own appearance unless the application styles them. One transparent renderer serves the stage; the canvas does not receive pointer events. `emVfxAnchor` accepts `button`, `checkbox`, `radio` and `surface`. The GPU material is an explicit proxy for each projected control and does not capture or light arbitrary DOM. The stage currently preallocates four GPU control layers. It reports `backend` and `error` signals. It uses Three.js `0.187.0`, with WebGPU first and a WebGL2 fallback. Static native controls remain usable if initialization fails. Motion pauses under `prefers-reduced-motion` or `[motion]="false"`.

The package has Angular 21 and Three.js peer dependencies. It is a local review build, not a published npm release. The previous `styles.css` asset belongs only to the legacy CSS/SVG components and is not required for `em-vfx-stage`.
