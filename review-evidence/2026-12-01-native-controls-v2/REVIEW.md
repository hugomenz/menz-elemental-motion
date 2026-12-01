# Elemental Motion — native control VFX review

Status: **Built and testable** on `codex/G-009-elemental-gpu-vfx`. Hugo's visual approval is pending. This branch is not merged or deployed; the public Pages site still shows the earlier rejected SVG/CSS experiment.

## What changed after feedback

- The normal demo shows a button, a checkbox and a two-option radio group. They remain native HTML controls, with normal checked and selected states and keyboard behavior. The GPU canvas is projected behind them.
- Fire has no rectangular GPU backing or edge ring. Noise advects the flame and smoke upward; activation releases ash and embers from the top of the selected control.
- Water uses moving surface shading, dripping streams, an expanding impact wave and visible sprite droplets on activation.
- Light moves across explicit control proxies and each activation creates a short flash that brightens nearby proxies.
- Recording, renderer diagnostics and backend selection live behind `?debug=1`; they are test tools. The normal view has none of the “Local prototype” or backend labels.

## Actual recordings

Open [the viewer](index.html) for the transparent WebM captures on the demo's dark backing. The files are direct `canvas.captureStream(30)` + `MediaRecorder` output from the local production build in the browser, without compositing or retouching. The requested 30 FPS is not a measured frame rate. The videos exclude native DOM labels and pointer, so review the interactive prototype as well.

Browser metadata loaded for all three clips, and local video decoding found changing frames. Playback inside the Codex in-app browser's viewer tab crashed during inspection, so the viewer is supplied as a convenience, not claimed as playback-verified there. The three direct WebM files are the primary recordings.

| Effect | Recording | Recorded actions |
|---|---|---|
| Fire | [fire-canvas.webm](fire-canvas.webm) | Button, checkbox and radio activations |
| Water | [water-canvas.webm](water-canvas.webm) | Button, checkbox and radio activations |
| Light | [light-canvas.webm](light-canvas.webm) | Button and checkbox activations; radio flash was separately browser checked |

The [previous GPU capture set](../2026-12-01-gpu-vfx/REVIEW.md) is retained as a before comparison, not as evidence for these new effects.

## How to review

```sh
npm ci --prefix angular-demo --legacy-peer-deps
npm run build:lib
npm run dev
```

Open `http://127.0.0.1:4313/?element=fire`; Water and Light are selectable in the element strip. `?motion=off` pauses motion; `?backend=webgl2&debug=1` forces the fallback for testing. `?debug=1` also provides a manual recording download. The static production build was checked locally under `/menz-elemental-motion/` on port 4314, which is not a deployment.

## Technical and visual limits

- Three.js 0.187.0 TSL materials and instanced textured quads render on GPU. Particle kinematics are CPU-updated; water is an analytic wave field, not a fluid solver; fire is procedural combustion imagery, not a combustion simulation; light illuminates explicit GPU proxies, not arbitrary DOM pixels or real scene geometry.
- One renderer and frame scheduler serve the stage. Four control layers are preallocated; this is a bounded prototype, not an unlimited production component library.
- The earlier public SVG/CSS exports remain for compatibility, but are outside this GPU study. The other four named elements remain marked Later.
- Physical GPU model, device coverage, frame timing, memory trend, 200% zoom, system reduced-motion emulation, touch hardware and screen-reader testing are still unverified. Runtime performance has not been profiled.
- Visual quality and material credibility require Hugo's review; a passing build and visible particles do not imply approval.
