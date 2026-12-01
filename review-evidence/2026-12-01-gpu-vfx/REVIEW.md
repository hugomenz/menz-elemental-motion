# GPU VFX prototype — review evidence

Status: interactive local prototype on `codex/G-009-elemental-gpu-vfx`, based on `origin/main` `c42238f`. Hugo's visual approval is **pending**. No merge, Pages deployment or npm release has occurred. The public Pages URL still shows the earlier rejected SVG/CSS experiment.

## Run and inspect

From the repository root, install from `angular-demo/package-lock.json` with `npm ci --prefix angular-demo --legacy-peer-deps`, then run `npm run build:lib` and `npm run dev`. Open `http://127.0.0.1:4313/?element=fire`, or change `element` to `water` or `light`. The static production build was also served locally under `http://127.0.0.1:4314/menz-elemental-motion/`; port 4314 is a temporary QA server, not a deployment. `?backend=webgl2` forces the fallback; `?motion=off` stops continuous motion.

The [clip viewer](index.html) supplies the demo's dark backing behind transparent, unedited WebM captures. Directly opening a WebM in a white player can make the transparent background appear white. Recordings contain the actual GPU canvas pixels, but exclude the native HTML text and browser pointer. Open the interactive demo to judge attachment to native controls.

| Effect | Observed behavior in local browser | Clip | Frame | Limits |
|---|---|---|---|---|
| Fire | Evolving flames and separate smoke rise around one native button; three horizontally distinct clicks emitted bursts and point particles. | [fire-canvas.webm](fire-canvas.webm) | [fire-canvas.png](fire-canvas.png) | Procedural shader, not combustion simulation; particle movement is CPU-updated and GPU-rendered. |
| Water | Two impacts, a drag and a button click created spatial ripples and tile refraction; droplets and a drying dark patch were visible. | [water-canvas.webm](water-canvas.webm) | [water-canvas.png](water-canvas.png) | Analytic damped wave field, not a fluid solver; wetness is on the rendered proxy only. |
| Light | Moving source illuminated left and right receivers independently; button activation remained native. | [light-canvas.webm](light-canvas.webm) | [light-canvas.png](light-canvas.png) | Explicit GPU receiver proxies, no arbitrary DOM lighting, shadow casting or bloom pass. |

The browser loaded all clips with no media error. Media metadata reported Fire **11.85 s**, Water **11.61 s**, Light **11.78 s**, each **1323 × 587 px**. Captured in the Codex in-app browser on Windows from the local production build with the page reporting **WebGPU**. Physical GPU model, software-renderer status, device DPR at recording time and true capture FPS were not established; `captureStream(30)` requests 30 FPS but is not a measured frame rate.

## Technical decisions

Three.js and `@types/three` are pinned to `0.187.0`. One lazy-loaded `WebGPURenderer` serves each `em-vfx-stage`; TSL materials render fire/smoke, normal-based water/refraction and position-dependent light. Dynamic point geometries render embers, ash and drops, while their positions are updated on the CPU. `emVfxAnchor` measures native targets and forwards local pointer and keyboard activation without cancelling DOM events. WebGPU is preferred; WebGL2 uses the same material shaders. The stage pauses when hidden/offscreen or when motion is disabled. See [ADR 001](../../docs/ADR-001-renderer.md).

The scene has two explicit receiver surfaces plus a native button for water/light; fire only shows the button. The current engine provisions three receiver materials and is not yet a general unlimited-target engine. Older SVG/CSS exports remain for compatibility, but are not used in this demo. Three.js and `@types/three` are MIT licensed; no third-party textures, shader sources or reference demo assets were copied.

## Verification

| Check | Result | Evidence / limit |
|---|---|---|
| Angular app, library and package | Pass | `npm ci --legacy-peer-deps --cache .npm-cache` restored 448 packages from the lockfile; `npm run check` builds the library/demo and runs `npm pack --dry-run`; the demo imports the packaged public API. |
| Real GPU pixels and WebGPU | Pass | Local production preview reported `webgpu`; clips loaded with moving shader effects. Physical GPU device identity unknown. |
| Forced WebGL2 | Pass | Fire, Water and Light routes each reported `webgl2` and rendered visibly in the local production preview. |
| Pointer and keyboard | Partial | Surface impacts and native button clicks worked; Enter activated the button once, including with motion off. Touch and disabled button behavior were not exercised on a physical touch device. |
| Resize and scroll | Partial | Visual checks at 375, 768, 1280 and 1920 px showed effects attached to controls; no page-level horizontal overflow was observed at the measured widths. DPR 2 and 200% zoom were not verified. |
| URL, reload, history | Pass | Direct production routes loaded under `/menz-elemental-motion/`; browser Back and Forward restored Water and Light/Motion state. |
| Reduced motion | Partial | `motion=off` produced byte-identical consecutive screenshots; native Enter still activated. System preference emulation was not available. |
| Screen reader | Not tested | AX tree exposed the native button, effect choices and controls; no named screen-reader session was run. |
| Runtime cleanup and failure | Partial | A local preview omitted the lazy GPU module; the page reported `static · GPU unavailable`, disabled recording and still activated its native button. Ten rapid effect switches left the page on Fire with no new console errors. Offscreen disposal and resource-count stress were not measured; a GPU device-init failure was not simulated. |
| Production base path and console | Partial | Built files ran at `/menz-elemental-motion/` locally; current production preview had no console warning/error on tested interactions. One WebGPU device-lost message occurred during an earlier development-page unload; not reproduced in the final production interaction. |
| Licenses and assets | Pass | Exact Three versions in lockfile; MIT licenses inspected in installed packages. GPU prototype has no external textures/assets. `npm audit --omit=dev` reported zero runtime vulnerabilities; `npm ci` reported ten moderate advisories among development dependencies. |
| Runtime performance | Not tested | No median/p95 frame intervals, GPU timing, startup latency or memory trend measured. Final build: 141.51 kB raw initial and 839.55 kB raw lazy GPU chunk (42.58 / 186.29 kB estimated transfers). Baseline initial was 157.63 kB raw. Build sizes are not runtime performance. |

The visual acceptance rows V1–V7 remain **pending Hugo's judgment**. The first three effects are a concrete review slice; Ice, Electric, Nature and Metal remain marked Later. No broad component expansion or publication is authorized by this evidence.

## Visual review question

Please watch each clip in the dark viewer and use the local interactive demo. Which of Fire, Water and Light has a credible enough physical direction to keep, and what specifically feels wrong in its motion, material or response? The code and build checks do not substitute for that decision.
