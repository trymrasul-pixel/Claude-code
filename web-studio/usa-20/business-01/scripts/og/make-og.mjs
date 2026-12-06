// Renders public/og-the-custom-edge.jpg and public/icon-512.png.
// Needs `npm run preview` running (captures a still of the live hair plate).
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = fileURLToPath(new URL('.', import.meta.url));
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
await ctx.addInitScript(() => localStorage.setItem('tce.consent', JSON.stringify({ v: 2, maps: false, at: 'og' })));
const p = await ctx.newPage();
await p.goto(process.env.QA_URL || 'http://localhost:4173/');
await p.waitForSelector('[data-plate].is-live');
await p.waitForTimeout(300);
await (await p.$('.plate__frame')).screenshot({ path: here + 'plate.png' });
const og = await b.newPage({ viewport: { width: 1200, height: 630 } });
await og.goto('file://' + here + 'og.html');
await og.evaluate(() => document.fonts.ready);
await og.waitForTimeout(300);
await og.screenshot({ path: here + '../../public/og-the-custom-edge.jpg', type: 'jpeg', quality: 86 });
const ic = await b.newPage({ viewport: { width: 512, height: 512 } });
await ic.goto('file://' + here + 'icon.html');
await ic.evaluate(() => document.fonts.ready);
await ic.waitForTimeout(200);
await ic.screenshot({ path: here + '../../public/icon-512.png' });
await b.close();
console.log('og + icon written');
