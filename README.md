# Elemental Motion

**Built and testable proof of concept.** Seven motion styles for small Angular interfaces: Light (sweep), Fire (flicker), Water (flow), Ice (facet), Electric (arc), Nature (growth), and Metal (glint). Each changes the surface edge, button feedback, and three loader forms. The library uses standalone Angular components and directives.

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

The standalone library lives in `angular-demo/projects/elemental-motion`. It exports a theme directive, a projected surface component, a button directive, and three loader components. Import `@hugomenz/elemental-motion/styles.css` once as a global stylesheet. A local package tarball can be built with `npm pack ./angular-demo/dist/elemental-motion` after `npm run build:lib`. The package has not been published to npm.

```ts
import {
  EmButtonDirective, EmDotsComponent, EmProgressComponent,
  EmSpinnerComponent, EmSurfaceComponent, EmThemeDirective,
} from '@hugomenz/elemental-motion';

@Component({
  imports: [
    EmButtonDirective, EmDotsComponent, EmProgressComponent,
    EmSpinnerComponent, EmSurfaceComponent, EmThemeDirective,
  ],
  template: `
    <section emTheme="water" [emEdge]="true" [emShadow]="true" [emMotion]="true">
      <em-surface>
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

`emTheme` accepts `light`, `fire`, `water`, `ice`, `electric`, `nature`, or `metal`. `emEdge`, `emShadow`, and `emMotion` are optional booleans. The host app owns button actions, loading state and error handling. Each loader accepts a text `label` for assistive technology. Animations stop under `prefers-reduced-motion: reduce` and when `emMotion` is false.

## Verify

```sh
npm ci --prefix angular-demo --legacy-peer-deps
npm run check
```

`check` builds the Angular library and demo, then inspects the package contents. This POC does not promise compatibility beyond the declared Angular 21 peer dependency, a production workflow, or an npm release.

MIT licensed. The visuals and demo data are synthetic.
