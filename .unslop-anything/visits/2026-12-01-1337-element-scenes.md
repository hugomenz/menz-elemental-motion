# Elemental Motion: physical element scenes

Verdict: The published specimen had seven color palettes, but Light did not illuminate and Fire and Water had no recognizable forms.

Stack: Angular 21 standalone library and responsive demo. Reviewed the public before state and the local after state in Chromium.

Top task: choose an element and recognize its effect immediately, then inspect the button and loaders. Scope: the single specimen and its seven choices.

Score before: **19/24 — Outpatient**. Task path 4 · Truth 4 · Native fit 4 · States 3 · Access 3 · Specificity 1. The controls worked, but the selected element mostly changed border color and generic motion.

Score after: **22/24 — Discharged**. Task path 4 · Truth 4 · Native fit 4 · States 3 · Access 3 · Specificity 4. Each element now has a distinguishable shape, motion, and corresponding small component treatment. The browser checks below support this judgment; it is not user research.

Performance: Not profiled. The scene uses inline SVG and CSS with no new dependency or image requests; filters and continuous animations may still cost render time on slower devices.

## Treatment

- Kept the seven-choice selector, dark specimen, disclosures, local action states, and shareable URL. Added an optional `EmSceneComponent` to the Angular package and placed it beside the element name.
- Light has a luminous core, rays, expanding wavefronts and spill on the specimen. Fire has animated flame tongues, smoke, embers and ash. Water has staggered falling droplets, layered moving waves, ripples and splashes.
- Ice draws frost around a faceted crystal; Electric flashes along forked paths; Nature grows branches and leaves; Metal shows a brushed, beveled plate with a passing reflection.
- Changed the spinner forms and dot shapes to echo each element. Gave the seven buttons distinct pressed feedback. The scene remains recognizable when motion is off.
- Adjusted Ice and Nature after the first browser pass because their strokes began almost invisible. Replaced visibly jagged Water and Ice borders with smooth moving highlights.

## Detector triage

The final scoped scan found one `slop-gradient`, one `status-dot`, and ten `glow-shadow` matches. The Electric gradient is the named edge effect, the dots are an actual labeled loader, and localized glow depicts light, heat, electrical discharge or ice shine inside the specimen. These choices are recorded in the chart. The scanner has no image understanding and did not verify the page.

## Verification and limits

- `npm run check` passed: Angular library and production demo built, and the package dry run includes compiled JavaScript, declarations, CSS and README.
- Chromium reviewed Light, Fire, Water, Ice, Electric, Nature and Metal on desktop, with Fire, Water and Light also inspected at 375 CSS px. Screens were inspected at 375, 768, 1280 and 1920 CSS px; no horizontal overflow appeared. All seven scenes had their own active CSS animations.
- The Motion switch stopped the Fire scene and spinner animations in computed styles while the flame remained visible. Loading and error states were reachable; browser Back restored URL state; keyboard Tab showed a visible focus outline. English title, description and canonical URL were present. Local console showed no warnings or errors.
- OS reduced-motion emulation, 200% browser zoom, screen reader review and performance profiling were not completed. The CSS reduced-motion fallback was inspected, but that is not an OS test.
