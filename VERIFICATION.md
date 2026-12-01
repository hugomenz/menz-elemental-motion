# Elemental Motion verification — 2026-12-01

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
