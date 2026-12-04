// Renders public/og-dc-auto-spa.jpg and public/icon-512.png.
// Needs `npm run preview` running (captures a still of the live WebGL scene).
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = fileURLToPath(new URL('.', import.meta.url));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
const p = await ctx.newPage();
await p.goto(process.env.QA_URL || 'http://localhost:4173/');
await p.waitForSelector('[data-gl-panel].is-live');
await p.addStyleTag({ content: '.hero__copy,.stage__bar,.stage__shade,[data-consent]{display:none!important}' });
await p.waitForTimeout(300);
await (await p.$('[data-gl-panel]')).screenshot({ path: here + 'panel.png' });
const og = await b.newPage({ viewport: { width: 1200, height: 630 } });
await og.goto('file://' + here + 'og.html');
await og.waitForTimeout(500);
await og.screenshot({ path: here + '../../public/og-dc-auto-spa.jpg', type: 'jpeg', quality: 86 });
const ic = await b.newPage({ viewport: { width: 512, height: 512 } });
await ic.goto('file://' + here + '../../public/favicon.svg');
await ic.screenshot({ path: here + '../../public/icon-512.png' });
await b.close();
console.log('og + icon written');
