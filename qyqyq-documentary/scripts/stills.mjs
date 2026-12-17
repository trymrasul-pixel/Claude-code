// Render arbitrary frames with one bundle + one browser:  node scripts/stills.mjs out/stills 60 300 ...
import { bundle } from '@remotion/bundler';
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';
import { execSync } from 'node:child_process';
const [outDir, ...frames] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const exe = execSync("ls -d /opt/pw-browsers/chromium_headless_shell-*/*/ | head -1").toString().trim() + 'chrome-headless-shell';
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts'), publicDir: path.resolve('public') });
const browser = await openBrowser('chrome', { browserExecutable: exe, chromiumOptions: { gl: 'swangle' } });
const comp = await selectComposition({ serveUrl, id: process.env.COMP || 'Documentary', puppeteerInstance: browser, browserExecutable: exe });
const N = Number(process.env.PAR || 3);
const list = frames.map(Number);
let k = 0;
async function worker() {
  while (k < list.length) {
    const f = list[k++];
    const out = path.join(outDir, `f${String(f).padStart(4, '0')}.jpg`);
    await renderStill({ composition: comp, serveUrl, frame: f, output: out, imageFormat: 'jpeg', jpegQuality: 90, puppeteerInstance: browser, chromiumOptions: { gl: 'swangle' }, browserExecutable: exe, scale: Number(process.env.SCALE || 1) });
    console.log('ok', f);
  }
}
await Promise.all(Array.from({ length: N }, worker));
await browser.close({ silent: true });
