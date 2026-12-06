/*
 * The Custom Edge QA — browser automation with Playwright.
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
    await ctx.addInitScript(() => localStorage.setItem('tce.consent', JSON.stringify({ v: 2, maps: false, at: 'qa' })));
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
  ok('external links: maps, the business’s own Goldie booking page, its phone', external.every((h) => /google\.com\/maps|maps\.apple\.com|waze\.com|policies\.google\.com|book\.heygoldie\.com\/TheCustomEdge|^tel:\+16825214129$/.test(h)), external.join(', '));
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
  ok('real Google Map iframe embedded by default', /^https:\/\/maps\.google\.com\/maps\?q=2613\+Weisenberger\+St.*output=embed/.test(src || ''), src);
  ok('browser requests the Google map', google.length > 0, `${google.length} request(s) (blocked by this sandbox's network, expected to render on the open web)`);
  const [acc, rej] = await Promise.all([page.$eval('[data-consent-accept]', (b) => b.getBoundingClientRect()), page.$eval('[data-consent-reject]', (b) => b.getBoundingClientRect())]);
  ok('"Keep map on" and "Turn map off" equally prominent', Math.abs(acc.width - rej.width) < 2 && Math.abs(acc.height - rej.height) < 2);
  await page.click('[data-consent-reject]');
  ok('"Turn map off" removes the map', (await page.$('[data-map] iframe')) === null && (await page.isVisible('[data-map-gate]')));
  ok('opt-out stored', (await page.evaluate(() => JSON.parse(localStorage.getItem('tce.consent')).maps)) === false);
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
  if (SHOTS) { await page.waitForTimeout(900); await page.screenshot({ path: 'qa/screenshots/_mobile-menu-390.jpg', type: 'jpeg', quality: 80 }); }
  await page.keyboard.press('Escape');
  ok('Escape closes mobile menu', await page.isHidden('[data-mobile-menu]'));
  const ctas = await page.$$eval('.hero__actions a', (as) => as.map((a) => a.getAttribute('href')));
  ok('hero CTAs: the business’s Goldie booking page + click-to-call', ctas[0] === 'https://book.heygoldie.com/TheCustomEdge' && ctas[1] === 'tel:+16825214129', ctas.join(' , '));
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
  await page.waitForSelector('[data-plate].is-live, [data-plate].no-canvas', { timeout: 8000 });
  ok('reduced motion: plate renders (still) and headline visible', await page.isVisible('#hero-title'));
  const a = await page.$eval('[data-plate-canvas]', (c) => c.toDataURL()).catch(() => '');
  await page.waitForTimeout(1500);
  const b = await page.$eval('[data-plate-canvas]', (c) => c.toDataURL()).catch(() => '');
  ok('reduced motion: plate is a still (no demo, no regrowth loop)', a && a === b, `${a.length} vs ${b.length}`);
  await ctx.close();
}

// 8. No JavaScript: content still readable
{
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/index.html`);
  ok('no-JS: loader hidden', await page.isHidden('[data-loader]'));
  ok('no-JS: all 7 days of hours present', (await page.$$('[data-hours] li')).length === 7);
  ok('no-JS: headline and booking/call buttons visible', (await page.isVisible('#hero-title')) && (await page.isVisible('.hero__actions a')));
  if (SHOTS) await page.screenshot({ path: 'qa/screenshots/_nojs-1280.jpg', type: 'jpeg', quality: 80 });
  await ctx.close();
}

// 9. Hero plate: live canvas, the pointer trims the hair, chalk line reads inches; live status
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  // returning visitor: choice made, so the privacy card doesn't sit over the plate
  await ctx.addInitScript(() => { sessionStorage.setItem('tce.loader', '1'); localStorage.setItem('tce.consent', JSON.stringify({ v: 2, maps: false, at: 'qa' })); });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-plate].is-live', { timeout: 8000 });
  ok('hero plate canvas renders', true);
  await page.waitForTimeout(3500); // let the demo pass finish
  const box = await page.$eval('[data-plate-canvas]', (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  const before = await page.$eval('[data-plate-canvas]', (c) => c.toDataURL());
  const y = box.y + box.h * 0.75;
  await page.mouse.move(box.x + 4, y);
  await page.mouse.move(box.x + box.w - 4, y, { steps: 24 });
  const measuring = await page.$eval('[data-plate]', (e) => e.classList.contains('is-measuring') && e.classList.contains('is-touched'));
  const read = await page.textContent('[data-plate-read]');
  ok('pointer shows the chalk line with an inch reading', measuring && /^\d+[⅛¼⅜½⅝¾⅞]? in$/.test(read), read);
  await page.waitForTimeout(300);
  const after = await page.$eval('[data-plate-canvas]', (c) => c.toDataURL());
  ok('moving across the plate trims the hair (canvas changes)', before !== after);
  const st = await page.$eval('[data-status]', (e) => e.className);
  ok('live open/closed status set (Central time)', /is-open|is-closed/.test(st), st);
  const today = await page.$$eval('[data-hours] [aria-current=date]', (els) => els.length);
  ok('today is marked in the hours ledger', today === 1);
  await ctx.close();
}

await browser.close();
const failed = results.filter((r) => !r.pass);
writeFileSync('qa/qa-results.json', JSON.stringify({ base: BASE, at: new Date().toISOString(), total: results.length, failed: failed.length, results }, null, 2));
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
