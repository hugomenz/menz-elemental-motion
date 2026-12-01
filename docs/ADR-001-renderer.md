# ADR 001: Scoped Three.js GPU stage

Status: experimental, pending visual review (2026-12-01).

## Decision

Use Three.js `WebGPURenderer` and node materials for the first Angular VFX prototype. A lazily loaded `em-vfx-stage` owns one transparent canvas, renderer, scene and frame scheduler. The stage projects native controls above the canvas; `emVfxAnchor` measures each control and forwards input without replacing its native click or keyboard behavior. Fire, water and light are separate GPU materials or meshes in the same scene. The renderer prefers WebGPU and can use WebGL2; the demo exposes a forced WebGL2 option for review.

## Why

The earlier SVG/CSS experiment did not convey the requested element behavior. This slice needs animated material, light response and particles, while keeping Angular components and native controls usable. The [Three.js renderer guide](https://threejs.org/manual/#en/webgpurenderer) describes WebGPU-first rendering, asynchronous initialization and WebGL2 fallback. [Three.js TSL](https://threejs.org/docs/pages/TSL.html) allows the material expressions to run in both backends. The [official volumetric fire example](https://threejs.org/examples/webgpu_volume_fire.html) informed flame evolution, and the [WebGL Water reference](https://www.madebyevan.com/webgl-water/) informed wave propagation and visible refraction. No reference code or assets were copied.

## Scope and limits

- Fire: shader flame and smoke, plus bounded GPU-rendered instanced ember and ash quads. Particle positions are simulated on the CPU; this is **not** a GPU particle simulation or physically based combustion.
- Water: analytic impact waves, moving surface shading, highlights, drips and GPU-rendered splash droplets. This is **not** a heightfield fluid solver or arbitrary DOM refraction.
- Light: a moving source changes illumination of explicit receiver proxy materials according to position, surface normal and falloff. It does **not** illuminate arbitrary DOM pixels or provide real shadow casting.
- A stage has one renderer. The current prototype provisions four material layers for a button, checkbox and two radio options; a custom surface anchor can occupy one of those layers. The fixed count is an API limitation to resolve before broad component adoption.
- `prefers-reduced-motion`, a motion input, offscreen and document visibility stop continuous rendering. The native controls remain available if GPU setup fails. Accessibility and performance across devices still need review.

## Alternatives left for later

WebGPU compute particles or heightfield simulation may improve physical behavior, but would create a different WebGL2 fallback. Postprocessing, real DOM capture, arbitrary receiver counts and more element presets wait for the fire/water/light visual decision. The public GitHub Pages build remains the previous experiment until Hugo approves a reviewed revision and authorizes deployment.
