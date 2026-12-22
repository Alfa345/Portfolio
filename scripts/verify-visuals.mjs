import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { once } from 'node:events';
import { spawn } from 'node:child_process';

const root = new URL('../', import.meta.url);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
// Serve only public site paths, never the notebook collections or checkout root.
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname.replace(/^\//, '') || 'index.html';
    if (!/^(?:index\.html|tools\.html|favicon\.svg|(?:assets|css|js|vendor|reports)\/(?:[\w-][\w.-]*\/)*[\w-][\w.-]*)$/.test(path)) throw new Error('Not public');
    const data = await readFile(new URL(path, root));
    res.writeHead(200, { 'Content-Type': types[extname(path)] || 'application/octet-stream' }).end(data);
  } catch {
    res.writeHead(404).end();
  }
});

server.listen(8000, '127.0.0.1');
await once(server, 'listening');
try {
  const tests = spawn(process.execPath, ['--test'], { cwd: root, stdio: 'inherit' });
  const [code] = await once(tests, 'exit');
  process.exitCode = code ?? 1;
} finally {
  server.close();
}