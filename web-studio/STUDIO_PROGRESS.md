# STUDIO_PROGRESS

Resume point for the autonomous web studio (Master Prompt 3.3). One business at a time; finished projects are preserved.

| # | Business | Folder | Status | Notes |
|---|---|---|---|---|
| 01 | Traditions Barber Parlor Of River North | — | not started | |
| 02 | Final Touch Hand Car Wash & Detailing | — | not started | |
| 03 | **Ultrashine Hand Car Wash & Detailing** — 4558 N Elston Ave, Chicago | `business-03/` | **site complete (preview build), sales pack ready** — 2026-12-04 | Owner must confirm hours (7 vs 8 AM conflict) and services; permission + domain needed to launch. Research via web search only (direct site access blocked in the build sandbox). Zips: `business-03-ultrashine.zip` (source), `business-03-cloudflare-pages.zip` (deploy) |
| 04 | **DC Auto Spa & Detailing** — 5835 W Grand Ave, Chicago | `business-04/` | **site complete (preview build), sales pack ready** — 2026-12-04 | **No public phone number** (site uses directions as primary CTA; don't use Better West Auto Repair's number, same address). Hours from one directory → owner must confirm. 127/127 QA checks. Zips: `business-04-dc-auto-spa.zip` (source), `business-04-cloudflare-pages.zip` (deploy) |
| 05 | Once Over Car Care and Detail | — | not started | |
| 06 | First Wheel | — | not started | |
| 07 | Çetin's GENTLEMEN'S BARBER (Berlin) | — | not started | |
| 08 | HIVO Barbershop Alexanderplatz (Berlin) | — | not started | |
| 09 | Locki Barber Shop (Berlin) | — | not started | |
| 10 | Börschel GmbH (Berlin) | — | not started | |

## Business-03 design fingerprint (do not reuse for other projects)

"Wet Specimen": light rinse page + live WebGL bead panel · Big Shoulders Display / Instrument Serif / Archivo · Chicago flag sky `#9FD3EE` + star red `#D3221A` · six-point glint · squeegee loader · "wipe" motion verb · hairline menu board.
The other Chicago car washes (02, 04, 05) must get clearly different concepts, type, palette, loader and interaction.

## Business-04 design fingerprint (do not reuse)

"Under the light": dark cinematic bay · WebGL inspection lamp with swirl/dust/film before-after slider · Unbounded / Hanken Grotesk / JetBrains Mono · film `#08080A` + bone `#ECE6DA` + amber `#F5A524` · scene slates SC.01–05, Chicago timecode, end-credits services, film-strip hours, viewfinder map, end-card footer · "bay lights" LED loader with shutters · subtitle-bar privacy notice.
Next Chicago car washes (02, 05) need yet another direction (e.g. light/editorial or industrial, no dark cinema, no WebGL paint panel).

## Environment notes

- Build sandbox network: npm registry OK; Google, Yelp, Awwwards, Behance, finddax etc. blocked → research through search snippets only; Google Map rendering can't be screenshotted.
- QA: `npm run preview` + `npm run qa` inside each project.

---

# USA-20 list (Master Prompt 3.3 — 20 businesses, received 2026-12-06)

New projects go in `web-studio/usa-20/business-NN/` (the Chicago folders above are kept as they are). Lead 20 (Sima's Baking) is redesign-only, with the user's approval.

| # | Business | Folder | Status | Notes |
|---|---|---|---|---|
| 01 | **The Custom Edge** — 2613 Weisenberger St, Suite 146, Fort Worth, TX | `usa-20/business-01/` | **site complete (preview build), sales pack ready** — 2026-12-06 | Suite conflict 146 (Goldie) vs 152 (Booksy); phone single-source (MapQuest); lead's Gmail + Instagram **unconfirmed**; licence record expired 2018 → owner must confirm. Booking = owner's Goldie page (link). 125/125 QA. Zips: `usa-20/business-01-the-custom-edge.zip` (source), `usa-20/business-01-cloudflare-pages.zip` (deploy) |
| 02–20 | see the prompt file | — | not started | |

## USA-20 business-01 design fingerprint (do not reuse)

"Cut to fit": light tailor's order book on pattern-paper grid · Canvas 2D hair engraving trimmed by the pointer + chalk line reading inches · Fraunces / Schibsted Grotesk / IBM Plex Mono · paper `#efe8dc` + ink `#1d1a16` + oxblood `#6e261c` + brass rules · numbered plates I–V, tape-measure appointment, stitched price card, ledger hours · "tape & cut" loader (4 tape marks, oxblood cut through the wordmark) · claim-ticket privacy notice with perforated stub.
Next barbers/salons in the list need a different direction (no pattern paper, no Fraunces, no engraving/ruler motif).
