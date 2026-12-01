# Elemental Motion: native control GPU study

Verdict: The previous GPU scene exposed its test rig and treated two generic surfaces as specimens; the revised scene lets the element react to recognizable controls, though the material look still needs Hugo's judgment.

Stack: Angular 21 standalone library and responsive demo, Three.js TSL with WebGPU/WebGL2. Scope: the single Fire/Water/Light review page and button, checkbox, radio actions.

Reviewed: running local production build at 1280 CSS px, including Fire, Water, Light and button activation. WebGL2 Fire was also inspected. The previous GPU visit and browser states provide the before evidence; this is not a user visual acceptance.

Score before: **17/24 — Outpatient**. Task path 2 · Truth 4 · Native fit 3 · States 3 · Access 2 · Specificity 3.

Score after: **21/24 — Discharged**. Task path 4 · Truth 4 · Native fit 4 · States 3 · Access 3 · Specificity 3. The controls work on desktop and at 375 CSS px. Access and specificity remain provisional because screen-reader use and the physical/material impression await review.

Performance: Not profiled. Angular build sizes are recorded in the work log, but they are not frame-time or memory evidence.

## Treatment

- Replaced the two abstract surface specimens with a native button, checkbox and two radio options. The controls keep browser selection and keyboard behavior.
- Gave each control the selected material's activation response. Fire pushes flames, embers and ash upward; Water sends an impact wave and droplets outward; Light flashes and changes local illumination.
- Removed the visible “Local prototype” and backend copy from the normal page. Recording, screenshot and backend settings are confined to `?debug=1`.
- Kept a quiet, flat review stage with the effects as the only strong color. The seven named choices remain in the navigation; four say Later.

## Verification

- `npm run check` passed: Angular library and demo builds plus package dry run. The detector scanned six demo source files and returned zero findings.
- In-app browser showed all three GPU effects and a native button activation at 1280 CSS px. Forced WebGL2 Fire reported `webgl2` and showed no new console warning/error.
- Native button Enter, checkbox state and radio arrow selection were checked in an earlier browser pass. The stage and normal demo keep their URL state and motion switch.
- 375/768/1280/1920 CSS px had been inspected before the final scrollbar-hiding polish. A fresh visible tab at 375 CSS px verified the final state: no document overflow, a horizontally scrollable element strip, three specimens in the intended stacked layout, and checkbox activation.
- Three direct browser canvas WebM recordings are in `review-evidence/2026-12-01-native-controls-v2/`. Their metadata loaded and local decoding found changing frames. The in-app browser video playback tab crashed, so playback in that viewer is not recorded as passed.

## Worth keeping

- The GPU canvas stays scoped to one Angular stage and does not intercept native pointer events.
- The backend, motion and intensity controls remain available for testing without dominating normal review.

## Not checked

200% zoom, OS reduced-motion emulation, touch hardware, screen-reader use, physical GPU model, frame timing and memory trend. No separate fresh-context reviewer was used in this single-agent task.
