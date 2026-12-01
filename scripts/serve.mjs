import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const allowedFiles = new Map([
  ['/demo/', ['demo/index.html', 'text/html; charset=utf-8']],
  ['/demo/index.html', ['demo/index.html', 'text/html; charset=utf-8']],
  ['/demo/demo.css', ['demo/demo.css', 'text/css; charset=utf-8']],
  ['/demo/demo.js', ['demo/demo.js', 'text/javascript; charset=utf-8']],
  ['/src/effects.css', ['src/effects.css', 'text/css; charset=utf-8']],
]);

export function createAppServer() {
  return createServer(async (request, response) => {
    const path = new URL(request.url, 'http://localhost').pathname;
    if (path === '/') {
      response.writeHead(302, { location: '/demo/' }).end();
      return;
    }
    const file = allowedFiles.get(path);
    if (!file) {
      response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Not found');
      return;
    }
    try {
      const body = await readFile(resolve(root, file[0]));
      response.writeHead(200, { 'content-type': file[1], 'cache-control': 'no-store' }).end(body);
    } catch {
      response.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' }).end('File unavailable');
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  createAppServer().listen(4312, '127.0.0.1', () => {
    process.stdout.write('Material Effects demo: http://127.0.0.1:4312/demo/\n');
  });
}
