# Elemental Motion: Angular usage tabs

Verdict: The VFX stage was inspectable, but a developer had to leave the demo and infer the Angular wiring.

Stack: Angular 21 standalone library and responsive review demo. Scope: the Fire/Water/Light page and its new TS, HTML and SCSS usage section.

Reviewed: running local production preview at 375, 768, 1280 and 1920 CSS px, plus source and build output. The earlier native-control visit is the before state. The visual effect itself still awaits Hugo's approval.

Score before: **20/24 — Outpatient**. Task path 3 · Truth 4 · Native fit 4 · States 3 · Access 3 · Specificity 3.

Score after: **21/24 — Discharged**. Task path 4 · Truth 4 · Native fit 4 · States 3 · Access 3 · Specificity 3. The usage example is now directly beside the live controls. Screen-reader use and visual acceptance remain unverified.

Performance: Not profiled. Build size is not a frame-time measure.

## Treatment

- Added keyboard-operable TS, HTML and SCSS tabs with a copy action. The TS example follows the selected effect and the URL retains the selected file.
- Gave the library stage a minimum height and a basic layout so no consumer SCSS is needed for VFX. The SCSS tab shows only an optional width constraint; native-control appearance remains the application's responsibility.
- Kept the code section visually quiet and subordinate to the live effect. Test capture and backend controls remain behind `?debug=1`.

## Verification

- `npm run check` and `git diff --check` passed. The Unslop detector scanned seven demo source files and returned zero findings.
- Browser checks confirmed arrow-key tab selection, direct URLs, Back/Forward, dynamic Water TS, copy confirmation and no new console errors.
- At 375, 768, 1280 and 1920 CSS px the document did not overflow horizontally. The code panel scrolls horizontally when needed.

## Worth keeping

- Native button, checkbox and radio behavior remains visible above the GPU canvas.
- The example is short enough to copy and does not present demo-only SCSS as a requirement.

## Not checked

200% zoom, light appearance, screen-reader use, physical GPU model, frame timing, memory trend and a separate consumer app rendering the default stage layout. No separate reviewer was used in this single-agent task.
