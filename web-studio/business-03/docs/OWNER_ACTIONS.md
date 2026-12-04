# Owner-dependent items & integrations

Nothing below is simulated on the site. Each item needs the owner's information or permission.

## Must confirm before launch

| # | Item | Why | Where to change |
|---|---|---|---|
| 1 | **Opening hours** (directories disagree on 7 vs 8 AM weekday opening) | Live "open/closed" status and structured data depend on it | `src/js/hours.js`, `partials/hours.html`, `partials/footer.html`, `partials/schema.html`, FAQ answers in `index.html` / `visit.html` |
| 2 | Preferred name spelling ("Ultrashine" vs "Ultra Shine") | Brand & search consistency | global search/replace |
| 3 | Service list (is "touchless" offered? any add-ons?) | Only publicly listed services are shown | `index.html` menu, `services.html` |
| 4 | Authorisation to publish & a domain | Site must not go live as official without it | see README → Launch |
| 5 | Legal review of Privacy & Accessibility pages | Written for the site as built; not reviewed by counsel | `privacy.html`, `accessibility.html` |

## Optional, ready to add

| Item | What's prepared | Owner provides |
|---|---|---|
| **Price list** | Each service has a "Price" spec row; FAQ text explains quotes | Approved prices (or "from $X") |
| **Photos / Gallery** | Layout accepts a gallery section; images go in `public/`, export WebP/AVIF | Own photos of the bay and finished cars, with permission from anyone pictured |
| **About page** | — | Short real story (owner name optional, years, approach) |
| **Online booking** | None active. Compatible options: Square Appointments, Calendly, Setmore — embed or link | Account + permission. If an embed sets cookies, add a consent category in `src/js/consent.js` and update `privacy.html` *before* enabling |
| **Reviews** | Not shown (unverified, third-party text) | Google Business Profile link; or written permission to quote |
| **Google Business Profile** | — | Add website URL to the profile after launch; link profile in footer |
| **Payment methods, holiday hours** | FAQ structure ready | Facts |
| **Analytics** | Deliberately none. If wanted: privacy-friendly cookieless analytics (e.g. Plausible) — still disclose in privacy page | Decision |

## Contact alternatives (verified)

- Phone: **(773) 283-0300** — click-to-call everywhere
- Address: **4558 N Elston Ave, Chicago, IL 60630** — Google Maps / Apple Maps / Waze links
