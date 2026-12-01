# Elemental Motion

An experimental, real-time GPU VFX layer for native Angular controls. The current review branch studies **fire, water and light**. It is awaiting visual review; neither the GPU prototype nor its appearance has been approved or deployed. [The public Pages demo](https://hugomenz.github.io/menz-elemental-motion/) is the earlier SVG/CSS experiment and does not show this branch.

The engine renders a transparent Three.js canvas inside a scoped Angular stage. Native buttons and surfaces remain ordinary HTML; `emVfxAnchor` forwards pointer and keyboard activation without cancelling DOM events. One renderer and frame scheduler serve the stage. Shaders render fire, smoke, a rippling/refracting water material and position-dependent light on explicit GPU surface proxies. GPU-rendered point particles provide embers, ash and water droplets. Other four element identifiers remain available in the legacy exports but are marked **Later** in the GPU demo.

## Run the review build

Requires Node.js 22.12 or newer.

```sh
npm ci --prefix angular-demo --legacy-peer-deps
npm run build:lib
npm run dev
```

Open `http://127.0.0.1:4313/?element=fire`, then select Water and Light. Move and click on the receivers; click the native button. Use `?backend=webgl2` to force the WebGL2 backend or `?motion=off` to view a static state. The browser reports the actual backend below the stage. The demo's native button only increments a local activation count. No network request or workflow is triggered.

The demo has a **Record canvas (12s)** action for unedited captures of actual GPU pixels, plus **Save frame**. The WebM clips preserve transparency; open the [dark review viewer](review-evidence/2026-12-01-gpu-vfx/index.html) to see the same backing color as the demo. Canvas recordings do not include the native DOM label or browser pointer; view the interactive demo to judge attachment to the HTML control. Review evidence is in `review-evidence/2026-12-01-gpu-vfx/`.

## Angular API under review

```ts
import { EmVfxAnchorDirective, EmVfxStageComponent } from '@hugomenz/elemental-motion';

@Component({
  imports: [EmVfxAnchorDirective, EmVfxStageComponent],
  template: `
    <em-vfx-stage effect="fire" [motion]="true" [intensity]="0.8">
      <button type="button" emVfxAnchor="button" (click)="launch()">
        Launch
      </button>
    </em-vfx-stage>
  `,
})
export class Example {}
```

The host application positions its controls and gives the stage an explicit size. The stage supplies the canvas positioning and lifecycle. `effect` currently accepts `fire`, `water` or `light`; `emVfxAnchor` accepts `button` or `surface`. `intensity` clamps to 0–1. `motion` and the system reduced-motion preference stop continuous rendering. The stage exposes `backend` (`initializing`, `webgpu`, `webgl2`, `static`) and `error` signals. A WebGL2 fallback is selectable; unsupported initialization leaves native controls usable.

The older `EmThemeDirective`, `EmSceneComponent`, surface/button directives, loaders and `styles.css` are retained for source compatibility. They are SVG/CSS studies, not part of the new GPU implementation or its evidence. There is no Angular Material dependency. The package has not been published to npm.

## Verify

```sh
npm run check
```

This builds the Angular library and demo under the Pages base path and inspects the package archive. The current renderer uses Three.js `0.187.0` and lazily loads the VFX engine. See `docs/GPU-VFX-WORKLOG.md` and `docs/ADR-001-renderer.md` for measured limits and decisions. No claim is made about broad browser/device support, physical accuracy or visual acceptance.

MIT licensed. All current shader expressions and particle data in the GPU prototype are authored in this repository; no external textures or demo assets are copied.
