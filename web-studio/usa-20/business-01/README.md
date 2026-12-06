# USA-20 · business-01 — The Custom Edge

Complete marketing website for **The Custom Edge**, men's hair specialist, 2613 Weisenberger St, Suite 146, Fort Worth, TX 76107.
Independently developed and offered for purchase — **not yet authorised or published as the business's official site.**

> Folder note: the 20-business USA list lives in `web-studio/usa-20/business-NN/` so the earlier Chicago projects in `web-studio/business-03/` and `business-04/` stay untouched.

**Concept: "Cut to fit" — a tailor's order book.** Pattern paper, ink, oxblood strop leather and brass rules. The hero is *Plate I. The edge*: a live engraving of hair drawn on a canvas; the visitor's pointer is the trimmer — every strand it passes is cut to that height, clippings fall, and a tailor's chalk line reads the length in inches. Hair regrows slowly. The page continues the trade-manual language: the appointment as a tape measure (0 → 45 min), prices on a stitched card, hours in a ledger with today marked and a live open/closed status, a real Google Map, and FAQ. Booking links to the business's own Goldie page; nothing is simulated. No photos, reviews, names or credentials are invented.

## Pages
| Page | File |
|---|---|
| Home (one page) — plate, appointment, prices, hours + Google Map, FAQ | `index.html` |
| Privacy & cookies (incl. the Goldie booking hand-off) | `privacy.html` |
| Accessibility statement | `accessibility.html` |
| 404 — "Cut a little too short." | `404.html` |

## Stack
Static HTML + CSS + vanilla JS built with **Vite 6**. No framework, no runtime dependencies. Canvas 2D illustration (`src/js/plate.js`). Self-hosted OFL fonts embedded in the stylesheet. Home page: 3 requests (+ the Google Map).

```
index.html, privacy.html, accessibility.html, 404.html
partials/      head, loader, header, footer, consent UI, map frame, JSON-LD (HairSalon)
src/js/        main, plate (hair engraving), loader (tape & cut), consent (map opt-out + GPC), hours (live status), ui
src/styles/    base (tokens, type, buttons), chrome (header/footer/loader/notice), sections
src/fonts/     woff2 + licences
public/        favicon, icon, OG image, robots.txt, manifest, _headers
scripts/       seo.mjs (sitemap/robots at launch), file-compat.mjs (works from disk), og/ (OG image + icon)
qa/            run-qa.mjs, qa-results.json, screenshots/
docs/          RESEARCH, REFERENCES, DESIGN, QA, OWNER_ACTIONS, SALES_PROPOSAL, ASSET_LICENSES
dist/          production build (preview mode)
```

## Install & run
Requires Node 18+.
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # preview build → dist/
npm run preview    # serve dist/ at http://localhost:4173
npm run qa         # needs `npm run preview` running + Playwright with Chromium
npm run og         # regenerate OG image + icon (needs preview running)
```
`dist/` works from a web server **and opened directly from disk** (double-click `dist/index.html`).

## Preview vs launch
| | `npm run build` (default, PREVIEW) | `SITE_URL=https://… npm run build:launch` |
|---|---|---|
| `<meta name="robots">` | `noindex, nofollow, noarchive` | `index, follow` |
| Preview ribbon | shown | removed |
| canonical, og:url, og:image | omitted | from `SITE_URL` |
| robots.txt | `Disallow: /` | `Allow: /` + sitemap |
| sitemap.xml | none | generated |

Copy `.env.example` → `.env` to set these. **Only use a confirmed domain owned by the business.**

## Deploy (after the owner's written approval)
Deploy the **built `dist/` folder** (`index.html` at its root).
- **Cloudflare Pages — direct upload:** Workers & Pages → Create → Pages → *Upload assets* → upload **`business-01-cloudflare-pages.zip`** (contents of `dist/`). Do **not** upload the source zip (its root is a folder → HTTP 404).
- **Cloudflare Pages — from Git:** root `web-studio/usa-20/business-01`, build `npm run build` (or `build:launch` with `SITE_URL`), output `dist`.
- **Netlify:** drag-and-drop `dist/`, or base `web-studio/usa-20/business-01`, build `npm run build:launch`, publish `dist`.
- **Other hosts:** upload `dist/`, set `404.html` as error page, copy headers from `public/_headers`.

For a private sales preview use Cloudflare Access or Netlify password protection — `noindex` alone is not privacy.

## Editing common content
- **Hours:** `src/js/hours.js` (HOURS) + ledger in `index.html` + `partials/footer.html` + `partials/schema.html` + FAQ.
- **Prices:** price card + FAQ in `index.html`, `priceRange` in `partials/schema.html`.
- **Phone / suite:** see `docs/OWNER_ACTIONS.md` for every location.
- **Booking link:** `https://book.heygoldie.com/TheCustomEdge` (search `heygoldie`).
- **Map:** `partials/mapframe.html`; US opt-out model, set `MAPS_DEFAULT_ON = false` in `src/js/consent.js` for opt-in.

## Owner-dependent items
See `docs/OWNER_ACTIONS.md`: suite number conflict (146 vs 152), single-source phone, hours/prices confirmation, beard-shaping price, current licence, permission to publish, domain.
