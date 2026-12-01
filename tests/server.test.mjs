import test from 'node:test';
import assert from 'node:assert/strict';
import { createAppServer } from '../scripts/serve.mjs';

test('direct demo route, CSS and missing route behave correctly', async (t) => {
  const server = createAppServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;

  const home = await fetch(base, { redirect: 'manual' });
  assert.equal(home.status, 302);
  assert.equal(home.headers.get('location'), '/demo/');

  const demo = await fetch(`${base}/demo/?material=fire`);
  assert.equal(demo.status, 200);
  assert.match(demo.headers.get('content-type'), /text\/html/);
  assert.match(await demo.text(), /name="material" value="fire"/);

  const css = await fetch(`${base}/src/effects.css`);
  assert.equal(css.status, 200);
  assert.match(css.headers.get('content-type'), /text\/css/);
  assert.match(await css.text(), /prefers-reduced-motion/);

  const missing = await fetch(`${base}/missing`);
  assert.equal(missing.status, 404);
});
