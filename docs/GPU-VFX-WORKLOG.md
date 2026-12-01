# GPU VFX prototype work log

Status: working local prototype on a review branch. Visual direction and publication require Hugo's review.

## Baseline, 2026-12-01

- Repository: `hugomenz/menz-elemental-motion`; checkout directory retains the old `menz-material-effects` name.
- Source base: `origin/main` at `c42238f`; implementation branch `codex/G-009-elemental-gpu-vfx`.
- Existing exports: `EmThemeDirective`, `EmSurfaceComponent`, `EmButtonDirective`, `EmSpinnerComponent`, `EmDotsComponent`, `EmProgressComponent`, `EmSceneComponent`, and `ElementalElement`. Existing visuals use SVG/CSS and were rejected by Hugo.
- Baseline `npm run check`: passed outside the restricted sandbox. Inside it, Angular's demo build could not read ancestor paths. Library build passed in both environments. Baseline demo bundle: 157.63 kB raw initial; this is a build statistic, not a runtime benchmark.
- `verify.yml` runs for PRs and main pushes. `deploy-pages.yml` runs only on main pushes or manual dispatch and its build job checks `refs/heads/main`. A review branch push does not deploy Pages.
- Reference demos inspected in the browser: Three.js volumetric fire (evolving hot volume and smoke; the in-app browser showed a low 4 FPS at inspection), Evan Wallace WebGL Water (heightfield ripples, reflective/refractive pool and recognizable tile substrate). These are behavior references; no assets or code copied.
- Three.js `0.187.0` and `@types/three` `0.187.0` selected from npm. Its official renderer guide documents async `init()`, WebGPU-first behavior, a WebGL2 backend with `forceWebGL`, and TSL node materials. Storage textures require a real WebGPU backend. The first prototype uses fragment shaders and bounded particles so the same visual path can be tested on WebGL2.

## Implementation checkpoint, 2026-12-01

- `em-vfx-stage` now creates one scoped transparent renderer, with native projected controls above it. `emVfxAnchor` forwards pointer and keyboard activation. The stage measures controls, handles resize/scroll/visibility, and stops continuous rendering for reduced motion. The renderer is lazy-loaded from the Angular demo.
- Fire: evolving shader flame and smoke, GPU-rendered points for embers and ash, and a localized click burst.
- Water: impact waves, refracted tile substrate, surface normals/highlights, wetness, meniscus and droplet splash/landing. This is an analytic shader study, not a fluid solver.
- Light: moving source, distance-dependent illumination on separate receiver proxy surfaces, specular response and click pulse. The native button still fires its Angular handler.
- The four remaining elements are marked `Later` in the demo. Legacy SVG/CSS exports remain available, but are not used in the GPU study. See [ADR 001](ADR-001-renderer.md) for boundaries.
- Current Angular build emits a lazy GPU chunk; the library depends on Three.js as a peer. Bundle size is a build statistic, not a runtime performance result.

## Browser checkpoint

Tested in the Codex in-app browser at `http://127.0.0.1:4313/`. The page reported WebGPU for the automatic backend. A forced WebGL2 fire route rendered. Native activation incremented the button count. The light source visibly changed which receiver was illuminated. Fire emitted a localized burst. Water clicks made expanding ripples over a distorted substrate. `motion=off` stopped visual changes across consecutive screenshots. This is implementation evidence, **not visual approval**. The browser did not expose a reliable device/GPU model or FPS sample. The final water refinements and recordings are tracked in `review-evidence/2026-12-01-gpu-vfx/`.

## Final technical checkpoint

- Fresh `npm ci --legacy-peer-deps --cache .npm-cache` restored 448 packages from the lockfile. `npm run check` passed: Angular library, demo under `/menz-elemental-motion/`, and package dry run. Final raw initial bundle 141.51 kB, estimated transfer 42.58 kB; lazy GPU chunk 839.55 kB raw, estimated transfer 186.29 kB. These are build outputs, not frame-rate data.
- `npm audit --omit=dev` reported zero runtime vulnerabilities. The full install reported ten moderate advisories in development dependencies; no automatic major-version fix was applied to this scoped prototype.
- Local production preview at `127.0.0.1:4314/menz-elemental-motion/` rendered all three effects with reported WebGPU. Forced WebGL2 rendered all three. Four responsive widths were inspected; the 375 px recording controls were refined. Direct routes and Back/Forward worked. Ten rapid preset switches produced no new console errors.
- A separate local failure preview omitted the lazy GPU chunk. The stage reported static mode, disabled capture actions and kept the native button usable. This tests module-load failure, not a physical GPU-init failure.
- Three direct GPU canvas WebM recordings were played in a local dark-background viewer. Each ran about 11.6–11.9 seconds at 1323 × 587 pixels. The alpha channel is transparent and the native DOM/cursor are outside the canvas; the viewer uses the demo backing color. See `review-evidence/2026-12-01-gpu-vfx/REVIEW.md` for exact paths, verification and untested items.
- Hugo has not accepted the visual direction. No merge, deployment or npm release occurred.
