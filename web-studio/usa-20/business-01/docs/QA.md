# QA report — USA-20 business-01 (The Custom Edge)

Date: December 6, 2026 · Tool: Playwright + Chromium (headless) against `vite preview` of the production build.
Reproduce: `npm run build && npm run preview`, then in a second terminal `npm run qa` (writes `qa/qa-results.json` and screenshots in `qa/screenshots/`).

## Automated results: **125 / 125 checks passed**

| Area | What was checked |
|---|---|
| 4 pages × 5 widths (390, 768, 1280, 1440, 1920) | HTTP 200 · zero console errors · no horizontal overflow · exactly one `<h1>` · preview build is `noindex` · full-page screenshot |
| Links | every internal link resolves; external links are map services, Google's privacy policy, the business's own Goldie booking page and its phone number only |
| Loader | shown on first visit, clears itself, does not replay within the session, skipped with reduced motion, hidden without JS |
| Google Map + privacy choices | real Google Maps iframe for 2613 Weisenberger St embedded by default · notice on first visit · "Keep map on" / "Turn map off" identical size · turning off removes the iframe, persists across reload and pages, no further Google requests · footer "Privacy choices" dialog reflects state and turns the map back on/off · Escape closes · in-place "Show Google Map" · **Global Privacy Control → map off, zero Google requests** |
| Hero plate | canvas renders · pointer shows the chalk line with an inch reading · moving across the plate trims the hair (canvas changes) |
| Live data | open/closed status from Central time · today marked in the hours ledger (`aria-current="date"`) |
| Keyboard / mobile | first Tab = skip link · mobile menu opens, `aria-expanded`, Escape closes · hero CTAs = Goldie booking + `tel:+16825214129` · main tap targets ≥ 40 px |
| Reduced motion | no loader · headline visible · plate is a still (no demo, no regrowth loop) |
| No JavaScript | loader hidden · all 7 days of hours · headline and booking/call buttons visible |

## Additional checks (run during the build)

| Check | Result |
|---|---|
| `dist/index.html` opened from disk (`file://`) | styles, embedded fonts, live plate and Google Map iframe present (the map request itself is blocked by the sandbox network) |
| Cloudflare-Pages-like server (applies `_headers` CSP, pretty URLs, `404.html`) | `/`, `/privacy`, `/accessibility` 200; unknown path → styled 404; 4 fonts load under the CSP; no CSP errors |
| Contrast (WCAG) | ink 14.2:1, ink-2 8.5:1, ink-3 5.9:1 (5.3:1 on paper-2), oxblood 8.8:1, paper on ink 14.2:1, light text on oxblood buttons 9.8:1 — brass used for decorative rules only |
| Visual review | screenshots at all widths inspected by eye; issues fixed (below) |

## Performance (local, unthrottled — indicative only)

Home: 3 requests (HTML, CSS 262 kB incl. four embedded fonts, JS 12 kB) + the lazy Google Map iframe. No images on the home page.

| Device (Playwright emulation) | Visit | LCP | CLS |
|---|---|---|---|
| Pixel 7 | first / repeat | 2.2 s / 0.22 s | 0 / 0 |
| iPhone 13 | first / repeat | 2.1 s / 0.22 s | 0 / 0 |
| Desktop 1440 | first / repeat | 2.0 s / 0.18 s | 0 / 0.001 |

First-visit LCP includes the deliberate "tape & cut" loader, which waits for real readiness and is capped at 3 s; repeat visits in the session skip it.

## Fixed during QA
- Privacy card was 560 px wide and covered the plate; on phones it hid "Book online" → narrowed to 468 px, actions in one row, compact text on phones.
- Mobile appointment tape: "45 min" overlapped "Out the door" → unit stacked under the number.
- Reduced-motion still showed floating clippings and red "fresh cut" tips (initial cut time 0) → no clippings in still mode; strands start un-cut.
- Engraving looked thin at the roots → added a tonal gradient at the base.

## Not tested / limits
- Real devices and Safari/Firefox engines (Chromium emulation only).
- The Google Map's rendered tiles (Google is unreachable from the sandbox; the iframe and its request are verified).
- Goldie booking flow itself (third-party page; the link is verified, nothing is embedded or simulated).
- Screen readers were not run; semantics checked in code (landmarks, headings, `aria-current`, labelled dialog, focus outlines).
