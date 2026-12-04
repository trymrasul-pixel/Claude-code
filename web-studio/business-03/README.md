# business-03 — Ultrashine Hand Car Wash & Detailing

Complete marketing website for **Ultrashine Hand Car Wash & Detailing**, 4558 N Elston Ave, Chicago, IL 60630 · (773) 283-0300.
Independently developed and offered for purchase — **not yet authorised or published as the business's official site.**

**Concept: "Wet Specimen".** An editorial, light "rinse-water" site with one live WebGL panel of wet black paint: visitors wipe the water beads dry with a cursor or finger. Chicago civic typography (Big Shoulders), the lake-blue and star-red of the city flag, a squeegee loader, and copy that tells the truth (no invented prices, reviews or history).

## Pages

| Page | File |
|---|---|
| Home — hero render, services menu, seasons, map + hours, FAQ | `index.html` |
| Services — four services with spec rows (price = quote) | `services.html` |
| Hours & directions — live status, hours, Google Map, Google/Apple/Waze, full FAQ | `visit.html` |
| Privacy & cookies | `privacy.html` |
| Accessibility statement | `accessibility.html` |
| 404 | `404.html` |

## Stack

Static HTML + CSS + vanilla JS, built with **Vite 6** (multi-page). No framework, no runtime dependencies. One hand-written WebGL 1 shader (`src/js/hero-gl.js`). Self-hosted OFL fonts. Output: one stylesheet (fonts embedded) + one script; ≈ 296 kB for the home page in 3 requests (plus the Google Map).

```
index.html, services.html, visit.html, privacy.html, accessibility.html, 404.html
partials/           shared header, footer, loader, consent UI, hours table, SVG art, JSON-LD
src/js/             main, hero-gl (shader), loader, consent (map opt-out + GPC), hours (live status), ui
src/styles/         base (tokens, type, buttons), chrome (header/footer/loader/consent), sections
src/fonts/          woff2 + licences
public/             favicon, icon, OG image, robots.txt, manifest, _headers (security headers)
scripts/seo.mjs     sitemap + robots for launch builds
scripts/file-compat.mjs  makes dist/ open correctly from disk (file://)
scripts/og/         OG image generator
qa/                 run-qa.mjs, results, log, screenshots
docs/               RESEARCH, REFERENCES, DESIGN, QA, OWNER_ACTIONS, SALES_PROPOSAL, ASSET_LICENSES
dist/               production build (preview mode)
```

## Install & run

Requires Node 18+.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # preview build → dist/
npm run preview    # serve dist/ at http://localhost:4173
npm run qa         # needs `npm run preview` running + Playwright with Chromium installed
```

`dist/` works both from a web server and **opened directly from disk** — double-click `dist/index.html` (fonts are embedded in the stylesheet and the script is a single classic file; `scripts/file-compat.mjs` enforces this on every build). The Google Map shows in both cases when the computer is online.

## Preview vs launch

| | `npm run build` (default, PREVIEW) | `SITE_URL=https://… npm run build:launch` |
|---|---|---|
| `<meta name="robots">` | `noindex, nofollow, noarchive` | `index, follow` |
| Preview ribbon | shown | removed |
| canonical, og:url, og:image | omitted | from `SITE_URL` |
| robots.txt | `Disallow: /` | `Allow: /` + sitemap |
| sitemap.xml | none | generated |

Copy `.env.example` → `.env` to set these permanently. **Only use a confirmed domain owned by the business.**

## Deploy (after the owner's written approval)

Any static host works; what gets deployed is the **built `dist/` folder** (it must have `index.html` at its root).

**Cloudflare Pages — direct upload (no Git):** Workers & Pages → Create → Pages → *Upload assets* → upload **`business-03-cloudflare-pages.zip`** (the contents of `dist/`, `index.html` at the root) or drag the `dist` folder itself. Do **not** upload the source zip: its root is `business-03/`, so Cloudflare finds no `index.html` and answers HTTP 404.

**Cloudflare Pages — from Git:** root directory `web-studio/business-03`, build command `npm run build` (or `npm run build:launch` with env `SITE_URL`), build output directory `dist`.

**Netlify:** drag-and-drop `dist/` (or the Cloudflare zip contents), or connect the repo with base directory `web-studio/business-03`, build `npm run build:launch`, publish `dist`.

**Other hosts:** upload the contents of `dist/`; set `404.html` as the error page; copy the headers from `public/_headers` into the server config.

`_headers` (security headers incl. CSP) is applied automatically by Cloudflare Pages and Netlify. It allows the embedded fonts (`font-src 'self' data:`) and the Google Map frame.

Private preview for the sales pitch: put the preview build behind Cloudflare Access or Netlify password protection — `noindex` alone is not privacy.

## Editing common content

- **Hours:** `src/js/hours.js` (live status) + `partials/hours.html` + `partials/footer.html` + `partials/schema.html` + the "When are you open?" FAQ answers.
- **Phone / address:** search for `283-0300` / `4558`.
- **Prices:** replace "Quoted by vehicle" in `services.html` spec rows.
- **Map:** the Google Maps embed URL is in the `data-map` attribute in `index.html` and `visit.html`. US opt-out model by default; set `MAPS_DEFAULT_ON = false` in `src/js/consent.js` for opt-in (EU-style) behaviour.

## Owner-dependent items

See `docs/OWNER_ACTIONS.md` — most importantly: confirm hours (sources disagree), services, permission to publish, and a domain. Online booking, gallery, reviews and an About page are documented as ready-to-add, not simulated.
