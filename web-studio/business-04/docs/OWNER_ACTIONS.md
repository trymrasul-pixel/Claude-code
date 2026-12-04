# Owner-dependent items & integrations

Nothing below is simulated on the site. Each item needs the owner's information or permission.

## Must confirm before launch

| # | Item | Why | Where to change |
|---|---|---|---|
| 1 | **Phone number** — none could be found publicly | A click-to-call button is the most useful addition for a car wash. Do **not** use the number of Better West Auto Repair (same address, different business) | Add `<a class="btn btn--amber" href="tel:+1…">` to `partials/header.html`, the hero actions in `index.html` and `partials/footer.html`; add `"telephone"` to `partials/schema.html` |
| 2 | **Opening hours** (one directory source: Mon–Sat 8–7, Sun closed) | Live status, film strip, JSON-LD and FAQ depend on it | `src/js/hours.js` (HOURS), hours list in `index.html`, `partials/footer.html`, `partials/schema.html`, header/menu text, FAQ Q.01 |
| 3 | Services actually offered (interior? ceramic? paint correction?) | Only the two Yelp categories are listed | SC.02 credits + FAQ in `index.html`, `partials/schema.html` |
| 4 | Whether detailing needs an appointment | FAQ Q.02 answers neutrally ("ask at the bay") | `index.html` |
| 5 | Authorisation to publish & a domain | Must not go live as official without it | README → Launch |
| 6 | Legal review of Privacy & Accessibility pages | Written for the site as built, not reviewed by counsel | `privacy.html`, `accessibility.html` |

## Optional, ready to add

| Item | What's prepared | Owner provides |
|---|---|---|
| Price list | "Pricing" credit row + FAQ explain quotes | Approved prices or "from $X" |
| Photo gallery ("dailies") | Film language suits a strip of real before/after photos | Own photos, permission from anyone pictured |
| Online booking | None active. Square Appointments, Calendly or Setmore can be linked/embedded | Account; add a consent category in `src/js/consent.js` and update `privacy.html` before enabling any embed that sets cookies |
| Reviews | Not shown (unverified third-party text) | Google Business Profile link or written permission to quote |
| Instagram / Facebook link | — | Confirmed handle |
| Spanish version | Structure allows `lang="es"` pages | Approved translation |
| Analytics | Deliberately none | Decision (cookieless option, disclosed in privacy page) |

## Contact alternatives (verified)

- Address: **5835 W Grand Ave, Chicago, IL 60639** — Google Maps / Apple Maps / Waze links on every page.
