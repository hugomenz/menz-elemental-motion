# POC verification — 2026-12-01

Status: **Built and testable** on the review branch. No npm publication or GitHub Pages deployment.

- `npm test`: passed. It checks demo JavaScript syntax and direct HTTP routes for the demo, stylesheet and missing-page response.
- `npm pack --dry-run --cache .npm-cache`: passed. The tarball contains only `LICENSE`, `README.md`, `package.json` and `src/effects.css`.
- In the local Chromium browser, each of the seven radio choices updated the card heading and `data-material` value. All three loader choices updated the selected loader class. Turning border, shadow and motion off removed the animated edge and shadow in computed styles.
- The primary button showed simulated loading, then completion; the separate error control showed a recoverable error message. A direct URL with `material=water&loader=dots&edge=off&shadow=off&motion=off` restored those choices. ArrowRight moved between radio choices; browser Back restored the previous material. No browser console warning or error was observed.
- Visual inspection at 375, 768, 1280 and 1920 CSS px found no horizontal overflow. The page title and Spanish copy rendered on direct load. The local demo has one language and is not published, so canonical and hreflang are not applicable.
- The stylesheet contains a `prefers-reduced-motion: reduce` rule. Motion was disabled in-browser through the demo control and computed animation became `none`; OS-level preference emulation and 200% browser zoom were not exercised. Performance was not profiled.

All data and action results in the demo are synthetic. Browser inspection is targeted POC QA, not a full accessibility or compatibility audit.
