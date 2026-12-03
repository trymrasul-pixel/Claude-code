import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const server = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); r.end(d); }); });
await new Promise(r => server.listen(0, r));
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: +process.argv[4] || 1600, height: +process.argv[5] || 700 } });
pg.on('pageerror', e => console.error(e)); pg.on('console', m => console.log(m.text()));
await pg.goto(`http://localhost:${server.address().port}/${process.argv[2]}`); await pg.waitForFunction(() => window.DONE, null, { timeout: 60000 });
await pg.screenshot({ path: process.argv[3] }); await b.close(); server.close();
