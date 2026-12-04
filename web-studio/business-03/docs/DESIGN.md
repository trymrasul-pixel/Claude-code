# Design documentation — Ultrashine

## Brief, distilled

A neighborhood hand car wash on Elston Avenue with no website, no social presence and no published prices. Customers decide in seconds: *Is it open? Where is it? Can I call?* The site must answer those instantly, and give the business a look that feels as clean as a freshly dried car — without inventing anything about them.

## Three directions explored

| | Direction | Idea | Verdict |
|---|---|---|---|
| A | **Wet Specimen** (chosen) | Editorial, light "rinse-water" page; one wet black paint panel rendered live in WebGL. You *wipe* beads off the paint. Chicago civic type and colours. | Shows the service instead of describing it; light page keeps it neighborhood-friendly, not nightclub-luxury; zero stock photography needed (none is licensed or verified). |
| B | Neon Night Bay | Dark cinematic site, LED-strip tunnel lighting, chrome type. | Too close to generic "premium detailing" templates; implies a tunnel wash and a luxury price point this business doesn't claim. |
| C | Menu-Board Brutalism | Hard-edged price-board grid, giant numbers, signage yellow. | Strong for a price-led car wash — but there are no verified prices to put on the board. |

A borrows C's best part — the numbered, rule-divided **menu** — so the site still reads like a car-wash menu board, but honestly ("quoted by vehicle").

## System

**Type**
- *Big Shoulders Display* (variable, 850–900) — condensed civic grotesk originally made for Chicago's city identity. Headlines, numbers, wordmark.
- *Instrument Serif Italic* — the human counter-voice: "by hand", "in.", "questions." One or two words per heading, never body copy.
- *Archivo* (variable width 100–125%) — body at 100%, micro-labels expanded to 120–125% with tracking, like spec-sheet captions.

**Colour**
| Token | Hex | Role |
|---|---|---|
| rinse | `#E8EDEB` | page — cool, water-white, not pure white |
| paint | `#07090B` | wet clear-coat black: hero panel, seasons, footer |
| ink | `#0B0D0E` | text |
| sky | `#9FD3EE` | Chicago-flag lake blue: highlights, today's hours, CTA band |
| signal | `#D3221A` | Chicago-star red: call buttons, glint mark, accents only |

Measured WCAG contrast: ink on rinse 16.5:1 · white on signal 5.2:1 · ink-3 (`#555E62`) on rinse 5.6:1 · ink on sky 12.1:1 · sky on paint 12.4:1 · "open" green `#157A41` on rinse 4.6:1.

**Grid** — 12 columns, fluid gutters, hairline rules instead of boxes. Square corners everywhere (paint panels, buttons, consent card) — no default rounding.

**Mark** — a six-pointed glint: a highlight on wet paint and a nod to the star of the Chicago flag. Rotates 60° on hover.

## Motion language: *the wipe*

One verb, used everywhere so it reads as identity rather than decoration:
- **Loader** — a sky-blue squeegee blade sweeps a beaded plate; the blurred wordmark behind becomes crisp.
- **Hero** — the visitor wipes the paint with cursor/finger; beads slowly return.
- **Menu rows** — hover pulls a sky sheet across the row, led by a blade.
- **Seasons** — scroll wipes each word ("ROAD SALT.") from grimy to clean; once clean it stays clean.
- **Buttons** — a narrow highlight passes over like light on fresh wax.

## Loader (bespoke)

`partials/loader.html`, `src/js/loader.js`. First visit per session only. The blade's travel is bound to real readiness — `document.fonts.ready` + the first rendered WebGL frame. It eases to ~60% while waiting and only completes when ready; it is never artificially delayed, has a 3 s cap, a 6 s CSS failsafe if JS breaks, is skipped for `prefers-reduced-motion`, is `aria-hidden`, and the page beneath is complete HTML.

## Hero shader

`src/js/hero-gl.js`: one fragment shader (WebGL 1, ~9 kB gz-free source, no libraries). Three layers of procedural beads act as tiny inverted lenses over studio softbox reflections; specular highlight follows the pointer; metallic flake; a 256-px "dry mask" canvas records wipes. DPR capped at 1.5–1.75, paused off-screen/hidden tab, one still frame for reduced motion, CSS fallback when WebGL is missing or the context is lost. Labelled on the page: "Real-time render, not a photograph."

## Consent UI

The site has **no cookies of its own and no analytics**, and the notice says so plainly. The one third party is the **real Google Maps embed** (home + directions), shown by default — a US opt-out model, chosen at the client's request so visitors see a real map immediately. The first-visit notice discloses it; "Keep map on" and "Turn map off" are the same size and style; "Manage" opens a dialog with a real toggle; footer "Privacy choices" re-opens it on every page; when off, the pages show the Elston schematic and make no request to Google. A Global Privacy Control signal turns the map off by default. One constant (`MAPS_DEFAULT_ON` in `src/js/consent.js`) switches to opt-in if the site ever needs EU-style consent. Visual: rinse card, ink hard shadow, Big Shoulders headline — the site's own voice. The map iframe is desaturated to sit in the palette and returns to full colour on hover/focus.

## Honesty decisions

- No photos of "our team", "our bay" or "our work": none exist that we may use. The hero is an explicitly labelled render.
- No ratings, review quotes, prices, years in business, eco claims, guarantees or product brands.
- No About or Gallery page: there is no verified story or imagery to fill them. Both are ready to add once the owner provides material (see OWNER_ACTIONS.md).
