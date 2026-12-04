# QA report — business-04 (DC Auto Spa & Detailing)

Date: December 4, 2026 · Tool: Playwright + Chromium (headless, WebGL via SwiftShader) against `vite preview` of the production build.
Reproduce: `npm run build && npm run preview`, then in a second terminal `npm run qa` (writes `qa/qa-results.json`, `qa/qa-log.txt`, screenshots in `qa/screenshots/`).

## Automated results: **127 / 127 checks passed**

| Area | What was checked |
|---|---|
| 4 pages × 5 widths (390, 768, 1280, 1440, 1920) | HTTP 200 · zero console errors · no horizontal overflow · exactly one `<h1>` · preview build is `noindex` · full-page screenshot |
| Links | every internal link resolves; external links are map services and Google's privacy policy only |
| Loader | shown on first visit, clears itself, does not replay within the session, skipped with reduced motion, hidden without JS |
| Google Map + privacy choices | real Google Maps iframe for 5835 W Grand Ave embedded by default · notice on first visit · "Keep map on" / "Turn map off" identical size · turning off removes the iframe, persists across reload and pages, no further Google requests · footer "Privacy choices" dialog reflects state, turns the map back on/off · Escape closes · in-place "Show Google Map" · **Global Privacy Control → map off, zero Google requests** |
| Hero | WebGL scene renders · before/after slider moves with arrow keys, Home, and mouse drag (`aria-valuenow` updates) |
| Live data | open/closed status set from Chicago time · today marked in the hours strip (`aria-current="date"`) · timecode clock ticks |
| Keyboard / mobile | first Tab = skip link · mobile menu opens, `aria-expanded`, Escape closes · primary CTA = directions · main tap targets ≥ 40 px |
| Reduced motion | no loader · headline visible · render is one still frame (no animation loop) |
| No JavaScript | loader hidden · all 7 days of hours · headline and directions visible |

## Additional checks (scripts run during the build, results below)

| Check | Result |
|---|---|
| `dist/index.html` opened from disk (`file://`) | styles, embedded fonts, WebGL scene and Google Map iframe all present |
| Cloudflare-Pages-like server (applies `_headers` CSP, pretty URLs, `404.html`) | `/`, `/privacy`, `/accessibility` 200, unknown path 404 with styled page; fonts load under the CSP (`font-src 'self' data:`), no CSP errors |
| Contrast (WCAG) | bone 16.1:1, secondary text 9.6:1, slates 6.2:1 (≥ 5.3:1 on panels), amber/film 9.8:1 |

## Performance (local, unthrottled — indicative only)

Home page: 3 requests (HTML 20 kB, CSS 172 kB incl. three embedded fonts → 116 kB gzip, JS 18 kB → 7 kB gzip) plus the lazy Google Map iframe.

| Device (Playwright emulation) | Visit | LCP | CLS |
|---|---|---|---|
| Pixel 7 | first / repeat | 1.8 s / 0.26 s | 0 / 0 |
| iPhone 13 | first / repeat | 2.1 s / 0.20 s | 0 / 0 |
| Desktop 1440 | first / repeat | 2.3 s / 0.39 s | 0.006 / 0.006 |

First-visit LCP includes the deliberate "bay lights" loader, which waits for real readiness (first WebGL frame on a *software* renderer here) and is capped at 3 s; repeat visits skip it.

Fixed during QA: desktop CLS 0.05 (embedded font swapped after first paint → `font-display: block`, safe because fonts are inside the stylesheet); repeat-visit LCP 1.2 s (headline waited for the script → entrance animation limited to the first visit); 404 outline numerals showed overlapping variable-font contours (→ "unlit sign" fill); hours times wrapping at 768 px; mobile menu opening under the header when the preview ribbon is shown; privacy notice covering the hero buttons at 1440 (moved right).

## Visual inspection

Screenshots in `qa/screenshots/` were reviewed at every width, plus loader, notice, dialog, mobile menu and no-JS states.

## Limitations — not tested

- **Google Maps rendering:** google.com is blocked by this sandbox's network, so the map's appearance (including the night-mode CSS filter) could not be seen. URL, insertion, removal and request behaviour were verified. Page screenshots show the "map off" viewfinder state.
- No real iOS/Android devices, no Safari/Firefox engine, no screen-reader session, no Lighthouse. WebGL ran on SwiftShader, so real GPU frame rate on phones was not measured.
- Business facts (hours, services) are not confirmed with the owner; no phone number exists on the site — see RESEARCH.md and OWNER_ACTIONS.md.

## Scores (self-assessment, 1–10)

| Criterion | Score | Evidence / remaining gap |
|---|---|---|
| Originality | 9 | Own inspection-light shader (swirl arcs around the lamp, film, water spots) + before/after slider; film-language system; no template |
| Art direction | 9 | One idea — "under the light" — runs from loader (bay lights) to hero, slates, credits, film strip, end card |
| Typography | 9 | Wide engineered display, neutral grotesk, mono for slates/timecode; balanced headings |
| Composition | 9 | Full-bleed stage, centered credits, film strip that turns vertical on phones |
| Responsiveness | 9 | 5 widths screenshot-verified, zero overflow |
| Commercial effectiveness | 8 | Directions, live status, hours, map everywhere; **no phone CTA until the owner provides a number** |
| Performance | 9 | 3 requests, CLS ≤ 0.006, repeat LCP ≤ 0.4 s; first-visit loader adds up to ~2 s |
| Accessibility | 9 | Keyboard slider, skip link, reduced motion, no-JS, contrast ≥ 5.3:1; no screen-reader run |
| Technical quality | 9 | 127 automated checks, works from server and from disk, CSP file, no console errors |
