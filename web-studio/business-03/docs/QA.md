# QA report — business-03 (Ultrashine)

Date: December 4, 2026 · Tool: Playwright + Chromium (headless, WebGL via SwiftShader) against `vite preview` of the production build.
Reproduce: `npm run build && npm run preview` then, in a second terminal, `npm run qa` (writes `qa/qa-results.json`, screenshots in `qa/screenshots/`).

## Automated results: **162 / 162 checks passed** (`qa/qa-log.txt`, `qa/qa-results.json`)

| Area | What was checked |
|---|---|
| 6 pages × 5 widths (390, 768, 1280, 1440, 1920) | HTTP 200 · zero console errors · no horizontal overflow · exactly one `<h1>` · preview build is `noindex` · full-page screenshot |
| Links | every internal link resolves (200); external links limited to `tel:` and map services |
| Loader | shown on first visit, clears itself, does not replay within the session, skipped with reduced motion, hidden without JS |
| Google Map + privacy choices | real Google Maps iframe embedded by default (home + directions) · notice on first visit · "Keep map on" / "Turn map off" identical size · turning off removes the iframe, persists across reload and pages, no further Google requests · footer "Privacy choices" dialog reflects state, can turn map back on and off · Escape closes · in-place "Show Google Map" · **Global Privacy Control → map off, zero Google requests** |
| Keyboard / mobile | first Tab = skip link · mobile menu opens, `aria-expanded`, Escape closes · primary CTA is `tel:` · main tap targets ≥ 40 px |
| Reduced motion | no loader, scroll-wipe words static, shader renders a single still |
| No JavaScript | content readable, hours table present, loader hidden |

## Performance (local, unthrottled — indicative only)

Home page: 3 requests (HTML, CSS with embedded fonts, one script) ≈ 296 kB, plus the lazy-loaded Google Map iframe.

| Device (Playwright emulation) | Visit | LCP | CLS |
|---|---|---|---|
| Pixel 7 | first / repeat | 300 / 228 ms | 0 / 0 |
| iPhone 13 | first / repeat | 208 / 184 ms | 0 / 0 |
| Desktop 1440 | first / repeat | 224 / 208 ms | 0.033 / 0.012 |

Fixed during QA: mobile CLS 0.23 (font swap + loader blade animated with `left`) → fonts embedded, blade on `transform`, no scroll lock under the loader → 0 on phones, < 0.04 on desktop (Google "good" < 0.1).

## Opening from disk

At the client's request the Google Map must be visible, and the site must also work when `dist/index.html` is opened by double-click. Verified: page opened via `file://` renders fully (styles, fonts, WebGL, loader) and inserts the Google Maps iframe.

## Visual inspection

Every screenshot in `qa/screenshots/` was reviewed. Issues found and fixed during review: hero title/line collision and oversized headline at 1440; consent card covering the hero CTAs (moved right); footer wordmark tiny (specificity bug); SVG line drawings not drawing (`pathLength` + `non-scaling-stroke` conflict); mobile eyebrow bullet hanging; schematic map pulse ring off-centre; wide-screen headline too small; a blended headline/panel overlap experiment that hurt legibility (reverted).

## Limitations — not tested

- **Google Maps rendering**: google.com is blocked by this sandbox's network, so the map's *appearance* could not be seen. Its URL, insertion, removal and request behaviour were verified. Page screenshots therefore show the "map off" schematic state.
- No real iOS/Android devices, no Safari/Firefox engine run, no screen-reader session, no Lighthouse (not installed). WebGL ran on a software renderer (SwiftShader), so GPU frame rate on phones is not measured.
- Facts (hours, services) are not verified with the owner — see RESEARCH.md.

## Scores (self-assessment, 1–10, with evidence)

| Criterion | Score | Evidence / remaining gap |
|---|---|---|
| Originality | 9 | Hand-written bead shader with "wipe dry" interaction; Chicago-specific type, palette, mark, schematic; no template |
| Art direction | 9 | One motion verb (the wipe) across loader, hero, menu, seasons, buttons |
| Typography | 9 | Condensed civic display + serif italic counter-voice + width-axis body |
| Composition | 9 | 12-col editorial grid, hairline menu board, rhythm of light/dark bands |
| Responsiveness | 9 | 5 widths screenshot-verified, zero overflow |
| Commercial effectiveness | 9 | Call in header on every page, live open status, three map apps, honest quote model. Would reach 10 with owner photos and prices |
| Performance | 9 | ≈ 296 kB, 3 requests, CLS 0 on phones; not field-tested on mid-range phones |
| Accessibility | 9 | Keyboard, skip link, reduced motion, no-JS, contrast ≥ 4.5:1; no screen-reader test run |
| Technical quality | 9 | 162 automated checks, works from server and from disk, no console errors, static output, CSP headers file |
