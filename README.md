# Elemental Motion

An experimental, real-time GPU VFX layer for native Angular controls. The current review branch studies **fire, water and light**. It is awaiting visual review; neither the GPU prototype nor its appearance has been approved or deployed. [The public Pages demo](https://hugomenz.github.io/menz-elemental-motion/) is the earlier SVG/CSS experiment and does not show this branch.

The engine renders a transparent Three.js canvas inside a scoped Angular stage. The demo projects a native button, checkbox and two radio options into that stage; `emVfxAnchor` forwards pointer and keyboard activation without cancelling DOM events. One renderer and frame scheduler serve the stage. GPU shaders render rising fire/smoke without an edge frame, moving water with dripping trails and an outward click wave, and position-dependent light with a click flash. Instanced textured quads render embers, ash and water droplets; their positions are currently updated on the CPU. The four other element identifiers remain available in the legacy exports but are marked **Later** in the GPU demo.

## Run the review build

Requires Node.js 22.12 or newer.

```sh
npm ci --prefix angular-demo --legacy-peer-deps
npm run build:lib
npm run dev
```

Open `http://127.0.0.1:4313/?element=fire`, then select Water and Light. Activate the native button, checkbox and either radio option with pointer or keyboard. Use `?backend=webgl2` to force the WebGL2 backend or `?motion=off` to view a static state. The demo's native button only increments a local activation count; the checkbox and radio retain their normal form behavior. No network request or workflow is triggered.

Recording and renderer controls are hidden from the normal demo. Add `?debug=1` to expose **Record canvas (12s)**, **Save frame** and the backend selector for testing. The three new unedited WebM clips preserve transparency; open the [current review viewer](review-evidence/2026-12-01-native-controls-v2/index.html) on its dark backing. Canvas recordings do not include native DOM text or the browser pointer; use the interactive demo to judge attachment to the HTML controls. The [first GPU iteration](review-evidence/2026-12-01-gpu-vfx/REVIEW.md) remains available for comparison.

## Angular API under review

```ts
import { EmVfxAnchorDirective, EmVfxStageComponent } from '@hugomenz/elemental-motion';

@Component({
  imports: [EmVfxAnchorDirective, EmVfxStageComponent],
  template: `
    <em-vfx-stage effect="fire" [motion]="true" [intensity]="0.8">
      <button type="button" emVfxAnchor="button" (click)="launch()">Launch</button>
      <label><input type="checkbox" emVfxAnchor="checkbox"> Enabled</label>
      <fieldset>
        <legend>Mode</legend>
        <label><input type="radio" name="mode" emVfxAnchor="radio"> A</label>
        <label><input type="radio" name="mode" emVfxAnchor="radio"> B</label>
      </fieldset>
    </em-vfx-stage>
  `,
})
export class Example {}
```

The stage supplies a minimum height, room above the controls for rising effects, a basic responsive layout, canvas positioning and lifecycle. No SCSS is required to make the VFX run; an application can still style its native controls or change the stage's size and layout. The local demo includes copyable TS, HTML and optional SCSS tabs for the selected effect. `effect` currently accepts `fire`, `water` or `light`; `emVfxAnchor` accepts `button`, `checkbox`, `radio` or `surface`. This bounded prototype preallocates four GPU control layers, so it is not yet an unlimited component engine. `intensity` clamps to 0–1. `motion` and the system reduced-motion preference stop continuous rendering. The stage exposes `backend` (`initializing`, `webgpu`, `webgl2`, `static`) and `error` signals. A WebGL2 fallback is selectable; unsupported initialization leaves native controls usable.

The older `EmThemeDirective`, `EmSceneComponent`, surface/button directives, loaders and `styles.css` are retained for source compatibility. They are SVG/CSS studies, not part of the new GPU implementation or its evidence. There is no Angular Material dependency. The package has not been published to npm.

## Verify

```sh
npm run check
```

This builds the Angular library and demo under the Pages base path and inspects the package archive. The current renderer uses Three.js `0.187.0` and lazily loads the VFX engine. See `docs/GPU-VFX-WORKLOG.md` and `docs/ADR-001-renderer.md` for verification, known limits and decisions. No claim is made about broad browser/device support, physical accuracy or visual acceptance.

MIT licensed. All current shader expressions and particle data in the GPU prototype are authored in this repository; no external textures or demo assets are copied.
