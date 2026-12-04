# business-04 — DC Auto Spa & Detailing

Complete marketing website for **DC Auto Spa & Detailing**, 5835 W Grand Ave, Chicago, IL 60639 (Belmont Central).
Independently developed and offered for purchase — **not yet authorised or published as the business's official site.**

**Concept: "Under the light".** A cinematic, dark detailing bay. The hero is a live WebGL render of a black car door under a detailer's LED inspection lamp: left of the line, swirl marks circle the lamp's reflection, dust sparkles and road film dulls the paint; right of the line, a mirror finish. Visitors move the lamp and drag the line (also by keyboard). The rest of the page keeps the film language: scene slates SC.01–SC.05, a live Chicago timecode, services as end credits, hours as a film strip with today lit, the address in a camera viewfinder with a real Google Map, and an end-card footer. Nothing is invented: no prices, reviews, photos or history.

## Pages

| Page | File |
|---|---|
| Home (one page) — hero render, the work, hours, location + Google Map, FAQ | `index.html` |
| Privacy & cookies | `privacy.html` |
| Accessibility statement | `accessibility.html` |
| 404 | `404.html` |

## Stack

Static HTML + CSS + vanilla JS, built with **Vite 6**. No framework, no runtime dependencies. One hand-written WebGL 1 shader (`src/js/hero-gl.js`). Self-hosted OFL fonts embedded in the stylesheet. Home page: 3 requests (+ the Google Map).

```
index.html, privacy.html, accessibility.html, 404.html
partials/           head, loader, header, footer, consent UI, map frame, JSON-LD
src/js/             main, hero-gl (shader + slider), loader, consent (map opt-out + GPC), hours (live status + timecode), ui
src/styles/         base (tokens, type, buttons), chrome (header/footer/loader/notice), sections
src/fonts/          woff2 + licences
public/             favicon, icon, OG image, robots.txt, manifest, _headers (security headers)
scripts/            seo.mjs (sitemap/robots for launch), file-compat.mjs (works from disk), og/ (OG image)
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
npm run qa         # needs `npm run preview` running + Playwright with Chromium
```

`dist/` works from a web server **and opened directly from disk** (double-click `dist/index.html`). The Google Map shows in both cases when the computer is online.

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

What gets deployed is the **built `dist/` folder** (`index.html` at its root).

- **Cloudflare Pages — direct upload:** Workers & Pages → Create → Pages → *Upload assets* → upload **`business-04-cloudflare-pages.zip`** (contents of `dist/`, `index.html` at the root) or drag the `dist` folder. Do **not** upload the source zip (its root is `business-04/` → HTTP 404).
- **Cloudflare Pages — from Git:** root directory `web-studio/business-04`, build command `npm run build` (or `npm run build:launch` with env `SITE_URL`), output `dist`.
- **Netlify:** drag-and-drop `dist/`, or base directory `web-studio/business-04`, build `npm run build:launch`, publish `dist`.
- **Other hosts:** upload the contents of `dist/`, set `404.html` as error page, copy headers from `public/_headers`.

`_headers` (CSP etc.) allows the embedded fonts (`font-src 'self' data:`) and the Google Map frame.
For a private sales preview use Cloudflare Access or Netlify password protection — `noindex` alone is not privacy.

## Editing common content

- **Phone (missing):** see `docs/OWNER_ACTIONS.md` #1 for exactly where to add click-to-call.
- **Hours:** `src/js/hours.js` (HOURS) + the film strip in `index.html` + `partials/footer.html` + `partials/schema.html` + header/menu text + FAQ Q.01.
- **Map:** embed URL in `partials/mapframe.html` (`data-map` + `<noscript>`). US opt-out model; set `MAPS_DEFAULT_ON = false` in `src/js/consent.js` for opt-in behaviour.
- **OG image:** `npm run preview` then `npm run og`.

## Owner-dependent items

See `docs/OWNER_ACTIONS.md` — most importantly a **phone number** (none is public), confirmation of hours and services, permission to publish, and a domain.
