# Elemental Motion

**Built and testable proof of concept.** Seven visual effects for small Angular interfaces. Light casts a radiating glow; Fire has moving flames, smoke, embers and ash; Water has layered waves, falling drops, ripples and splashes. Ice grows frost around a crystal; Electric flashes along forked bolts; Nature grows branches and leaves; Metal catches a moving reflection. Each element also changes the surface edge, button feedback and three loader forms. The library uses standalone Angular components and directives, SVG and CSS, without Angular Material or image assets.

[Interactive demo](https://hugomenz.github.io/menz-elemental-motion/) · [Source](https://github.com/hugomenz/menz-elemental-motion)

## Run locally

Requires Node.js 22.12 or newer.

```sh
npm ci --prefix angular-demo --legacy-peer-deps
npm run build:lib
npm run dev
```

Open `http://127.0.0.1:4313/`. The demo's run, complete and error states are simulated locally. It makes no service request.

## Angular API

The standalone library lives in `angular-demo/projects/elemental-motion`. It exports a theme directive, an optional element scene, a projected surface component, a button directive, and three loader components. Import `@hugomenz/elemental-motion/styles.css` once as a global stylesheet. A local package tarball can be built with `npm pack ./angular-demo/dist/elemental-motion` after `npm run build:lib`. The package has not been published to npm.

```ts
import {
  EmButtonDirective, EmDotsComponent, EmProgressComponent,
  EmSceneComponent, EmSpinnerComponent, EmSurfaceComponent, EmThemeDirective,
} from '@hugomenz/elemental-motion';

@Component({
  imports: [
    EmButtonDirective, EmDotsComponent, EmProgressComponent,
    EmSceneComponent, EmSpinnerComponent, EmSurfaceComponent, EmThemeDirective,
  ],
  template: `
    <section emTheme="water" [emEdge]="true" [emShadow]="true" [emMotion]="true">
      <em-surface>
        <em-scene element="water" />
        <button emButton type="button">Run sample</button>
        <em-spinner label="Loading" />
        <em-dots label="Loading" />
        <em-progress label="Loading" />
      </em-surface>
    </section>
  `,
})
export class Example {}
```

`emTheme` and the optional `em-scene` `element` input accept `light`, `fire`, `water`, `ice`, `electric`, `nature`, or `metal`. Keep their values in sync. `emEdge`, `emShadow`, and `emMotion` are optional booleans. The scene is decorative and hidden from assistive technology; the host app supplies its own visible element name, button actions, loading state and error handling. Each loader accepts a text `label` for assistive technology. Animations stop under `prefers-reduced-motion: reduce` and when `emMotion` is false, while the element shapes remain visible.

## Verify

```sh
npm ci --prefix angular-demo --legacy-peer-deps
npm run check
```

`check` builds the Angular library and demo, then inspects the package contents. This POC does not promise compatibility beyond the declared Angular 21 peer dependency, a production workflow, or an npm release.

MIT licensed. The visuals and demo data are synthetic.
