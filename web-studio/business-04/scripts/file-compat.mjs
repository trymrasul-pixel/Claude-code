// Post-build: make dist/ work when opened directly from disk (file://) as well
// as from any web server. The bundle is a single self-contained script with no
// imports, so it can run as a classic deferred script; `crossorigin` is dropped
// because file:// pages have no origin.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

for (const f of readdirSync('dist').filter((n) => n.endsWith('.html'))) {
  let html = readFileSync(`dist/${f}`, 'utf8');
  html = html.replace(/<script type="module" crossorigin src=/g, '<script defer src=');
  html = html.replace(/<link rel="stylesheet" crossorigin href=/g, '<link rel="stylesheet" href=');
  writeFileSync(`dist/${f}`, html);
}
// 404.html is served by hosts at any missing path (e.g. /a/b), so its links and
// assets must be root-absolute rather than relative.
{
  let html = readFileSync('dist/404.html', 'utf8');
  html = html.replace(/(href|src)="\.\//g, '$1="/');
  writeFileSync('dist/404.html', html);
}
for (const f of readdirSync('dist/assets').filter((n) => n.endsWith('.js'))) {
  const js = readFileSync(`dist/assets/${f}`, 'utf8');
  if (/(^|[;\n])\s*(import|export)\s/.test(js) || /\bimport\(/.test(js) || /import\.meta/.test(js)) {
    console.error(`[file-compat] ${f} still uses ES module syntax — cannot run as a classic script`);
    process.exit(1);
  }
}
console.log('[file-compat] dist/ works from a web server and from file://');
