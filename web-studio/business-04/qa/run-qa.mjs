/*
 * DC Auto Spa & Detailing QA — browser automation with Playwright.
 * Usage: npm run build && npm run preview  (in another terminal)  then  npm run qa
 * Env: QA_URL (default http://localhost:4173), QA_SHOTS=0 to skip screenshots.
 */
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = await import('playwright')); }

const BASE = (process.env.QA_URL || 'http://localhost:4173').replace(/\/$/, '');
const SHOTS = process.env.QA_SHOTS !== '0';
const pages = ['index.html', 'privacy.html', 'accessibility.html', '404.html'];
const widths = [390, 768, 1280, 1440, 1920];
const results = [];
const ok = (name, pass, detail = '') => { results.push({ name, pass: !!pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const IGNORE = /GPU stall due to ReadPixels|GL Driver Message|swiftshader/i;

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
mkdirSync('qa/screenshots', { recursive: true });

async function settle(page) {
  await page.waitForFunction(() => !document.documentElement.classList.contains('is-loading'), null, { timeout: 8000 });
  // scroll through so scroll-driven and reveal effects run, then return
  await page.evaluate(async () => {
    const step = Math.max(200, innerHeight * 0.6);
    for (let y = 0; y < document.body.scrollHeight; y += step) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 90)); }
    scrollTo(0, document.body.scrollHeight); await new Promise((r) => setTimeout(r, 400));
  });
}

// 1. Every page × width: console, overflow, h1, screenshot
for (const w of widths) {
  for (const p of pages) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w < 500 ? 844 : w < 1000 ? 1024 : 900 }, deviceScaleFactor: 1 });
    // Google is unreachable from the QA sandbox, so page screenshots use the
    // "map off" state (viewfinder) instead of an error frame. Map behaviour is tested in section 4.
    await ctx.addInitScript(() => localStorage.setItem('dc.consent', JSON.stringify({ v: 2, maps: false, at: 'qa' })));
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error' && !IGNORE.test(m.text())) errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(e.message));
    const res = await page.goto(`${BASE}/${p}`, { waitUntil: 'networkidle' });
    await settle(page);
    const info = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - innerWidth,
      h1: document.querySelectorAll('h1').length,
      title: document.title,
      noindex: !!document.querySelector('meta[name=robots][content*=noindex]'),
    }));
    ok(`${p} @${w}: loads (HTTP ${res.status()})`, res.status() === 200 || (p === '404.html' && res.status() === 200));
    ok(`${p} @${w}: no console errors`, errors.length === 0, errors.join(' | '));
    ok(`${p} @${w}: no horizontal overflow`, info.overflow <= 0, `overflow ${info.overflow}px`);
    ok(`${p} @${w}: exactly one h1`, info.h1 === 1);
    if (w === 1440) ok(`${p}: preview build is noindex`, info.noindex);
    if (SHOTS) {
      // hide the first-visit consent card in page screenshots; it has its own shot below
      await page.addStyleTag({ content: '[data-consent]{display:none!important}' });
      await page.evaluate(() => scrollTo(0, 0));
      await page.waitForTimeout(500);
      await page.screenshot({ path: `qa/screenshots/${p.replace('.html', '')}-${w}.jpg`, type: 'jpeg', quality: 80, fullPage: true });
    }
    await ctx.close();
  }
}

// 2. Internal links resolve
{
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const hrefs = new Set();
  for (const p of pages) {
    await page.goto(`${BASE}/${p}`);
    (await page.$$eval('a[href]', (as) => as.map((a) => a.href))).forEach((h) => hrefs.add(h.split('#')[0]));
  }
  for (const h of hrefs) {
    if (!h.startsWith(BASE)) continue;
    const r = await page.request.get(h);
    ok(`link ${h.replace(BASE, '') || '/'} → ${r.status()}`, r.status() === 200);
  }
  const external = [...hrefs].filter((h) => !h.startsWith(BASE));
  ok('external links are map services only', external.every((h) => /google\.com\/maps|maps\.apple\.com|waze\.com|policies\.google\.com/.test(h)), external.join(', '));
  await ctx.close();
}

// 3. Loader: first visit shows it, it clears, it doesn't replay
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/index.html`);
  const shown = await page.evaluate(() => document.documentElement.classList.contains('is-loading'));
  const t0 = Date.now();
  if (SHOTS) { await page.waitForTimeout(350); await page.screenshot({ path: 'qa/screenshots/_loader-1440.jpg', type: 'jpeg', quality: 80 }); }
  await page.waitForFunction(() => !document.documentElement.classList.contains('is-loading'), null, { timeout: 8000 });
  ok('loader shows on first visit', shown);
  ok('loader clears on its own', true, `${Date.now() - t0} ms incl. screenshot`);
  await page.goto(`${BASE}/privacy.html`);
  await page.goto(`${BASE}/index.html`);
  ok('loader does not replay within the session', !(await page.evaluate(() => document.documentElement.classList.contains('is-loading'))));
  await ctx.close();
}

// 4. Map + privacy choices (US opt-out model): map on by default, can be turned off, persists, can be turned back on
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const google = [];
  page.on('request', (r) => { if (/google\./.test(r.url())) google.push(r.url()); });
  await page.goto(`${BASE}/index.html`);
  await page.waitForFunction(() => !document.documentElement.classList.contains('is-loading'), null, { timeout: 8000 });
  await page.waitForSelector('[data-consent]:not([hidden])');
  if (SHOTS) await page.screenshot({ path: 'qa/screenshots/_consent-banner-1280.jpg', type: 'jpeg', quality: 80 });
  ok('notice visible on first visit', await page.isVisible('[data-consent]'));
  const src = await page.getAttribute('[data-map] iframe', 'src');
  ok('real Google Map iframe embedded by default', /^https:\/\/maps\.google\.com\/maps\?q=5835\+W\+Grand\+Ave.*output=embed/.test(src || ''), src);
  ok('browser requests the Google map', google.length > 0, `${google.length} request(s) (blocked by this sandbox's network, expected to render on the open web)`);
  const [acc, rej] = await Promise.all([page.$eval('[data-consent-accept]', (b) => b.getBoundingClientRect()), page.$eval('[data-consent-reject]', (b) => b.getBoundingClientRect())]);
  ok('"Keep map on" and "Turn map off" equally prominent', Math.abs(acc.width - rej.width) < 2 && Math.abs(acc.height - rej.height) < 2);
  await page.click('[data-consent-reject]');
  ok('"Turn map off" removes the map', (await page.$('[data-map] iframe')) === null && (await page.isVisible('[data-map-gate]')));
  ok('opt-out stored', (await page.evaluate(() => JSON.parse(localStorage.getItem('dc.consent')).maps)) === false);
  google.length = 0;
  await page.reload({ waitUntil: 'networkidle' });
  ok('opt-out persists across reload (no notice, no map, no Google request)', (await page.isHidden('[data-consent]')) && (await page.$('[data-map] iframe')) === null && google.length === 0, google.join(', '));
  await page.goto(`${BASE}/privacy.html`, { waitUntil: 'networkidle' });
  ok('opt-out applies across pages (no notice, no Google request)', (await page.isHidden('[data-consent]')) && google.length === 0);
  await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
  await page.click('footer [data-consent-open]');
  ok('footer link opens preferences dialog', await page.isVisible('[data-consent-dialog]'));
  if (SHOTS) await page.screenshot({ path: 'qa/screenshots/_consent-dialog-1280.jpg', type: 'jpeg', quality: 80 });
  ok('dialog toggle reflects current choice (off)', !(await page.isChecked('[data-pref-maps]')));
  await page.check('[data-pref-maps]');
  await page.click('[data-consent-save]');
  await page.waitForSelector('[data-map] iframe');
  ok('turning map back on restores it', true);
  await page.click('footer [data-consent-open]');
  await page.click('[data-consent-reject-all]');
  await page.waitForFunction(() => !document.querySelector('[data-map] iframe'), null, { timeout: 3000 }).catch(() => {});
  ok('"Reject optional" removes it again', (await page.$('[data-map] iframe')) === null);
  await page.click('footer [data-consent-open]');
  await page.keyboard.press('Escape');
  ok('Escape closes dialog', await page.isHidden('[data-consent-dialog]'));
  await page.click('[data-map-allow]');
  await page.waitForSelector('[data-map] iframe');
  ok('in-place "Show Google Map" works', true);
  await ctx.close();
}

// 5. Global Privacy Control → map off by default, no Google request
{
  const ctx = await browser.newContext();
  await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { get: () => true }));
  const page = await ctx.newPage();
  const google = [];
  page.on('request', (r) => { if (/google\./.test(r.url())) google.push(r.url()); });
  await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-consent]:not([hidden])');
  ok('GPC signal acknowledged in notice', await page.isVisible('[data-consent-gpc]'));
  ok('GPC: no map, no Google request', (await page.$('[data-map] iframe')) === null && google.length === 0);
  await ctx.close();
}

// 6. Keyboard + mobile menu
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/index.html`);
  await page.waitForFunction(() => !document.documentElement.classList.contains('is-loading'), null, { timeout: 8000 });
  await page.keyboard.press('Tab');
  ok('first Tab focuses skip link', await page.evaluate(() => document.activeElement.classList.contains('skip-link')));
  await page.click('[data-menu-toggle]');
  ok('mobile menu opens', await page.isVisible('[data-mobile-menu]'));
  ok('aria-expanded true', (await page.getAttribute('[data-menu-toggle]', 'aria-expanded')) === 'true');
  if (SHOTS) { await page.waitForTimeout(700); await page.screenshot({ path: 'qa/screenshots/_mobile-menu-390.jpg', type: 'jpeg', quality: 80 }); }
  await page.keyboard.press('Escape');
  ok('Escape closes mobile menu', await page.isHidden('[data-mobile-menu]'));
  const cta = await page.getAttribute('.hero__actions a', 'href');
  ok('primary CTA opens directions to 5835 W Grand Ave', /google\.com\/maps.*5835\+W\+Grand\+Ave/.test(cta || ''), cta);
  const tap = await page.$$eval('a, button', (els) => els.filter((e) => e.offsetParent && !e.closest('.visually-hidden, .prose, .consent__text, .site-footer, .faq__item p, address, .spec, .fine')).map((e) => [e.textContent.trim().slice(0, 24), Math.round(e.getBoundingClientRect().height)]).filter(([, h]) => h < 40));
  ok('main tap targets ≥ 40px tall', tap.length === 0, JSON.stringify(tap));
  await ctx.close();
}

// 7. Reduced motion
{
  const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
  ok('reduced motion: no loader', !(await page.evaluate(() => document.documentElement.classList.contains('is-loading'))));
  await page.waitForSelector('[data-gl-panel].is-live, [data-gl-panel].no-gl', { timeout: 8000 });
  ok('reduced motion: hero renders (still frame) and headline visible', await page.isVisible('#hero-title'));
  const a = await page.$eval('[data-gl]', (c) => c.toDataURL()).catch(() => '');
  await page.waitForTimeout(600);
  const b = await page.$eval('[data-gl]', (c) => c.toDataURL()).catch(() => '');
  ok('reduced motion: render is still (no animation loop)', a === b, `${a.length} vs ${b.length}`);
  await ctx.close();
}

// 8. No JavaScript: content still readable
{
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/index.html`);
  ok('no-JS: loader hidden', await page.isHidden('[data-loader]'));
  ok('no-JS: all 7 days of hours present', (await page.$$('[data-hours] li')).length === 7);
  ok('no-JS: headline and directions visible', (await page.isVisible('#hero-title')) && (await page.isVisible('.hero__actions a')));
  if (SHOTS) await page.screenshot({ path: 'qa/screenshots/_nojs-1280.jpg', type: 'jpeg', quality: 80 });
  await ctx.close();
}

// 9. Hero: WebGL live, before/after slider works by keyboard and pointer, live status
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => sessionStorage.setItem('dc.loader', '1'));
  const page = await ctx.newPage();
  await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-gl-panel].is-live', { timeout: 8000 });
  ok('hero WebGL scene renders', true);
  const v0 = Number(await page.getAttribute('[data-split]', 'aria-valuenow'));
  await page.focus('[data-split]');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  const v1 = Number(await page.getAttribute('[data-split]', 'aria-valuenow'));
  ok('before/after slider: arrow keys move it', v1 > v0, `${v0} -> ${v1}`);
  await page.keyboard.press('Home');
  ok('before/after slider: Home goes to minimum', Number(await page.getAttribute('[data-split]', 'aria-valuenow')) <= 10);
  const box = await page.$eval('[data-split]', (e) => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height * 0.4 }; });
  await page.mouse.move(box.x, box.y); await page.mouse.down(); await page.mouse.move(1100, box.y, { steps: 6 }); await page.mouse.up();
  const v2 = Number(await page.getAttribute('[data-split]', 'aria-valuenow'));
  ok('before/after slider: drag moves it', v2 > 60, `-> ${v2}`);
  const st = await page.$eval('[data-status]', (e) => e.className);
  ok('live open/closed status set (Chicago time)', /is-open|is-closed/.test(st), st);
  const today = await page.$$eval('[data-hours] [aria-current=date]', (els) => els.length);
  ok('today is marked in the hours strip', today === 1);
  const c1 = await page.textContent('[data-clock]'); await page.waitForTimeout(1200); const c2 = await page.textContent('[data-clock]');
  ok('timecode clock ticks', /^\d\d:\d\d:\d\d$/.test(c2) && c1 !== c2, `${c1} -> ${c2}`);
  await ctx.close();
}

await browser.close();
const failed = results.filter((r) => !r.pass);
writeFileSync('qa/qa-results.json', JSON.stringify({ base: BASE, at: new Date().toISOString(), total: results.length, failed: failed.length, results }, null, 2));
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
