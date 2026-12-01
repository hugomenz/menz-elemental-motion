# Elemental Motion verification — 2026-12-01

## GPU native-control review branch — 2026-12-01 (current review scope)

The current unpublished `codex/G-009-elemental-gpu-vfx` branch adds a transparent Three.js stage for Fire, Water and Light on a native button, checkbox and two radio options. Each activation triggers its material response. The normal demo keeps recording and backend labels hidden; `?debug=1` exposes test controls. Four other elements remain marked Later. The SVG/CSS verification below describes the earlier published version and does not establish approval of this GPU revision.

`npm run check` passed for this revision: Angular library and production demo builds plus package dry run. The local production preview on port 4314 was visually inspected for all three effects and button activation. Forced WebGL2 Fire reported `webgl2` and showed no new console warning/error. A fresh 375 CSS px browser tab checked the final mobile layout, no document overflow and checkbox activation. The real browser canvas captures and technical limits are in [current review evidence](review-evidence/2026-12-01-native-controls-v2/REVIEW.md). No runtime FPS profile or physical GPU model was obtained.

Hugo's visual approval is pending. No merge, Pages deployment or npm publication was made.

## Physical effects correction — 2026-12-01

Hugo found that the first public version changed colors and borders without visibly representing the named elements. The new local Angular package adds optional `EmSceneComponent`: Light radiance; Fire flames, smoke, embers and ash; Water waves, drops, ripples and splashes; Ice crystal and frost; Electric forked bolts; Nature branches and leaves; Metal brushed plate and reflection. Spinner shapes, dot shapes and pressed button feedback now vary by element. The existing controls and URLs remain.

Final local `npm run check` passed: package and production demo build plus package dry run. Chromium reviewed the seven scenes at desktop width and Light/Fire/Water at 375 CSS px, with additional layout checks at 768, 1280 and 1920 CSS px. The document width stayed below each viewport width. Computed styles showed active scene animations for every element; switching Motion off stopped Fire scene and spinner animations but kept the static flame visible. Loading/error states, URL Back, keyboard focus, metadata and local console were checked. [Focused visual report](.unslop-anything/visits/2026-12-01-1337-element-scenes.md). OS reduced-motion emulation, 200% zoom, screen reader use and performance profiling were not completed.

[PR #3](https://github.com/hugomenz/menz-elemental-motion/pull/3) passed [CI run 46648362606](https://github.com/hugomenz/menz-elemental-motion/actions/runs/46648362606) and merged as `e309cc8`. [Pages run 46648520463](https://github.com/hugomenz/menz-elemental-motion/actions/runs/46648520463) succeeded. The [live demo](https://hugomenz.github.io/menz-elemental-motion/) was checked in Chromium after deployment: Light, Fire and Water rendered their new scenes; direct `?element=fire&motion=off` loaded at 375 CSS px with a visible static flame, no horizontal overflow and no console warnings/errors. The original Light route was restored in the open browser tab.

Status: **Built and testable** Angular proof of concept. The seven styles and all demo actions use local, synthetic state. The package is not published to npm.

- `npm ci --prefix angular-demo --legacy-peer-deps` passed from a clean dependency install.
- `npm run check` passed: Angular library build, production demo build with `/menz-elemental-motion/` base path, and package dry run. The package contains compiled JavaScript, declarations, CSS and a README. The demo initial bundle is 137.54 kB raw.
- Local Chromium review at 375, 768, 1280 and 1920 CSS px: all seven selections showed distinct edge, spinner and progress animation classes; selection and browser Back changed the URL state. No horizontal overflow was observed at 375 CSS px.
- The run action showed loading and completion; the error action showed a recoverable message. Turning motion off removed the edge and spinner animations in computed styles. Direct `?element=electric&edge=off` navigation restored both choices. The seven controls worked with keyboard Enter and showed visible focus.
- Initial document language is English. Title, description and canonical URL point to the intended Pages address. No local browser console warnings or errors were observed.
- The stylesheet includes a `prefers-reduced-motion` fallback. Actual OS reduced-motion emulation, 200% zoom, screen-reader use and performance profiling were not exercised.

The focused visual review and detector triage are recorded in `.unslop-anything/visits/2026-12-01-1230-angular-demo.md`.

## Publication

[PR #1](https://github.com/hugomenz/menz-elemental-motion/pull/1) merged as `6ad5e2d`. [Pages run 46638809556](https://github.com/hugomenz/menz-elemental-motion/actions/runs/46638809556) succeeded. The [live demo](https://hugomenz.github.io/menz-elemental-motion/) rendered in Chromium at desktop and 375 CSS px, with English metadata, seven controls, a distinct Fire edge/progress pattern, and a direct `?element=electric&motion=off` route. The mobile document width stayed below the viewport, and no console warnings or errors were observed. The Menz Design System [portfolio link](https://hugomenz.github.io/menz-design-system/) was verified in EN/DE/ES and opened the published demo.
