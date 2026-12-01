# Menz Material Effects

**Status: Built and testable proof of concept.** Seven visual presets for animated borders, loaders, hover and click feedback. The reusable part is one CSS file; the demo uses a little JavaScript to switch presets and simulate an action. This repository is separate from `menz-design-system` so the interaction can be reviewed before choosing a framework wrapper or a larger component API.

Run the demo locally:

```sh
npm run dev
```

Open `http://127.0.0.1:4312/demo/`. No installation or external service is needed. The demo has no real network action; its loading, completion and failure states are simulated.

## The seven materials

| Value | Visual direction |
|---|---|
| `light` | Warm white and gold halo |
| `fire` | Amber and ember edge with a restrained flicker |
| `water` | Blue and cyan flowing edge |
| `ice` | Pale blue faceted edge |
| `electric` | Violet and blue pulse |
| `nature` | Green and lime breathing edge |
| `metal` | Silver glint with a slower rotation |

## Use the CSS

Copy [`src/effects.css`](src/effects.css) into a project, or install a tarball from `npm pack`. There is no npm release. The package exports `@hugomenz/material-effects/effects.css` for a local tarball consumer.

```html
<link rel="stylesheet" href="./effects.css">

<div class="matter" data-material="water" data-edge="on" data-shadow="on" data-motion="on">
  <button class="matter-surface matter-button" type="button">
    <span>Continue</span>
  </button>
  <span class="matter-loader matter-loader--ring" aria-hidden="true"></span>
  <span class="sr-only" role="status">Loading</span>
</div>
```

Change `data-material` to any of the seven values. Use `data-edge="off"`, `data-shadow="off"`, or `data-motion="off"` to suppress individual effects. The loader styles are `ring`, `dots`, and `bar`; change the suffix on `matter-loader--…`. Keep a text status alongside decorative loaders so assistive technology receives meaningful feedback. A `.matter-surface` needs an inner element, such as the `<span>` above, to sit above its animated edge.

The host can set `--matter-radius` on the `.matter` container to match its component shape (default `6px`).

The effect CSS contains no component state machine, network requests, images, fonts or runtime dependency. Host applications control loading, success and error states. The demo's click sequence exists only to inspect the visuals. Motion stops under `prefers-reduced-motion: reduce` even when `data-motion="on"`.

## Verify

```sh
npm test
npm pack --dry-run
```

`npm test` checks JavaScript syntax and the local static server's direct routes. Browser review should also cover the seven materials, three loaders, keyboard focus, motion preference and narrow layouts. This is a POC, not a published npm package or a production compatibility claim.

## Review questions

1. Are these seven materials distinct and useful, or should any be replaced?
2. Is an importable CSS layer enough, or should the next slice wrap it in Angular components?
3. Which effect deserves deeper work first: borders, loaders, hover, or click feedback?

MIT licensed. Original synthetic visuals; no customer or production integration is implied.
