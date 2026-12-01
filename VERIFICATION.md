# POC verification — 2026-12-01

Status: **Built and testable** on the review branch. No npm publication or GitHub Pages deployment.

- `npm test`: passed. It checks demo JavaScript syntax and direct HTTP routes for the demo, stylesheet and missing-page response.
- `npm pack --dry-run --cache .npm-cache`: passed. The tarball contains only `LICENSE`, `README.md`, `package.json` and `src/effects.css`.
- In the local Chromium browser, each of the seven radio choices updated the card heading and `data-material` value. All three loader choices updated the selected loader class. Turning border, shadow and motion off removed the animated edge and shadow in computed styles.
- The primary button showed simulated loading, then completion; the separate error control showed a recoverable error message. A direct URL with `material=water&loader=dots&edge=off&shadow=off&motion=off` restored those choices. ArrowRight moved between radio choices; browser Back restored the previous material. No browser console warning or error was observed.
- Visual inspection at 375, 768, 1280 and 1920 CSS px found no horizontal overflow. The page title and Spanish copy rendered on direct load. The local demo has one language and is not published, so canonical and hreflang are not applicable.
- The stylesheet contains a `prefers-reduced-motion: reduce` rule. Motion was disabled in-browser through the demo control and computed animation became `none`; OS-level preference emulation and 200% browser zoom were not exercised. Performance was not profiled.

All data and action results in the demo are synthetic. Browser inspection is targeted POC QA, not a full accessibility or compatibility audit.

## Demo design correction — 2026-12-01

After Hugo's visual review, the `unslop-anything` treatment replaced the template-like hero, nested cards and boxed control panel with a numbered material selector, one live specimen and a quieter CSS/code area. Existing data attributes and demo behavior are preserved; the CSS surface radius now defaults to `6px` and can be set with `--matter-radius`. The before/after diagnosis and limits are in `.unslop-anything/visits/2026-12-01-1120-demo.md`.

The updated demo was checked visually at 320, 375, 768, 1280 and 1920 CSS px, including the longest material name at 320/375. At 320 px, the document `scrollWidth` equaled `clientWidth` after a horizontal-overflow fix. Keyboard radio navigation retained visible focus. The seven materials, three loaders, edge/shadow/motion switches, simulated action/error, direct URL, Back and code copy were exercised in the browser. `npm test` and `npm pack --dry-run` passed. The scoped detector ran and returned one contextually accepted finding for the intentionally named dots loader (exit 1); no other findings were reported.

Actual 200% browser zoom, OS-level reduced-motion emulation, screen-reader use and performance profiling were not exercised. The final result is still a reviewable POC on a draft branch, not a release.
