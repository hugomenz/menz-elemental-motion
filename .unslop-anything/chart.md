# Chart

Stack: static HTML, CSS and JavaScript; Node static server for the local demo.
Platforms: responsive web.
Visits: on.

## Top tasks
1. Select one of seven materials and inspect the border, shadow, loaders and button feedback in `demo/`.
2. Change the loader or effect layers and copy the matching CSS example.

## Users and context
Developers reviewing an early CSS proof of concept, primarily at a desk, with a usable mobile review path. The effects are the object of review.

## Brand
- Color: no established brand color; the seven material palettes are functional options. The demo chrome is neutral so the chosen effect remains visible.
- Type: system sans for UI and system monospace for code.
- Keep: the seven named presets, three loader types, CSS data-attribute API and shareable URL state.
- Style: none. This is a provisional POC presentation, not an approved brand system.

## Accepted
- `status-dot`: the three dots in `.matter-loader--dots` are a named loading animation, not an unlabeled status indicator. The user requested selectable loaders on 2026-12-01; the adjacent text says “Puntos”.

## Off limits
- Real network actions and publication: this demo uses simulated loading and errors; the branch remains a draft PR pending review.
