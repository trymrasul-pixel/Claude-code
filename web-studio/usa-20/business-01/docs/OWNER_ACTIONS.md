# Owner actions — before The Custom Edge site can go live

Nothing is published. These need the owner's confirmation or input (file to change in brackets).

## Must confirm (facts on the site)
1. **Suite number** — Goldie says Suite 146, Booksy says 152. [`index.html` visit section, `partials/footer.html`, `partials/header.html` mobile menu, `partials/schema.html`, `partials/mapframe.html`, `partials/head.html`, map links]
2. **Phone (682) 521-4129** — found only on MapQuest. [all `tel:` links, `partials/schema.html`]
3. **Hours** Tue & Sat 9–5, Wed–Fri 9–7, Sun–Mon closed. [`src/js/hours.js` — single source for status; ledger in `index.html`; footer; FAQ; schema]
4. **Prices & menu** incl. the **beard shaping price** (shown as "See booking"). [`index.html` price card + FAQ, schema `priceRange`]
5. **"20 years"** and **"complimentary shampoo, style and a drink"** wording. [hero lead, appointment tape, FAQ]
6. Permission to quote **"I create any cut you like to fit your style."** [hero]
7. **Current Texas (TDLR) licence** — the only record found expired in 2018. The site makes no licence claim; confirm before launch.
8. **Goldie** remains the booking system (`https://book.heygoldie.com/TheCustomEdge`) — or give the new link.

## Optional
- Own photos (the chair, the suite door, finished cuts) for a small gallery — with written permission.
- Instagram handle (the supplied `h.m.customedge` could not be confirmed) → footer link.
- Email address for the site footer (the supplied Gmail could not be confirmed).
- Parking / building entrance tips for the Salon & Spa Galleria.

## Launch steps (owner-owned accounts only)
1. Written approval to publish as the official website.
2. Domain bought **in the owner's name** (nothing has been purchased).
3. Hosting in the owner's name (Cloudflare Pages / Netlify free tier).
4. `SITE_URL=https://their-domain npm run build:launch`, upload `dist/`.
5. Add the website to the Google Business Profile and to the Goldie/Booksy profiles.
