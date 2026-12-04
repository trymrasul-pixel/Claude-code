# Design document — business-04 (DC Auto Spa & Detailing)

## Brief analysis

- **Business:** neighbourhood hand car wash + detailing, 5835 W Grand Ave, Belmont Central, Chicago. No website, no phone found.
- **Visitor job:** "Are they open? Where exactly? What do they do?" — on a phone, often in or near the car.
- **Brand signal:** "Auto *Spa* & *Detailing*" → care, finish, attention — the opposite of a cheap tunnel wash.
- **Constraint:** no photos, prices, reviews or history may be invented. The design must create desire without fake content.

## Three concepts explored

1. **"Under the light" — cinematic detailing bay** *(selected)*. Dark bay, a black car door, an LED inspection lamp the visitor controls. Left of a line: swirls, dust, road film, water spots. Right: mirror finish. Film language (slates, timecode, credits, film strip, end card) frames a one-page site.
2. **"Work order" — industrial ticket.** Site as a shop work-order: carbon-copy paper, stamped status, checkbox services. Honest and local, but reads as a repair shop (and the neighbour at the same address *is* a repair shop) — rejected to avoid confusion.
3. **"Spa" — soft wellness minimalism.** Warm neutrals, serif, slow fades, foam. Matches the word "spa" but becomes generic and says nothing about cars; too close to many template car-wash sites — rejected.

Why 1 wins: it demonstrates the service (before → after) without a single invented claim or stock photo, it is specific to detailing (the inspection light is the trade's real tool), and it is visually opposite to business-03.

## System

| Token | Value | Use |
|---|---|---|
| `--film` | #08080A | page |
| `--graphite` / `-2` / `-3` | #121215 / #1B1B20 / #26262D | panels, frames |
| `--bone` / `--bone-2` | #ECE6DA / #B9B3A8 | text (16.1:1 / 9.6:1 on film) |
| `--steel` | #8A9099 | slates, fine print (6.2:1 on film, ≥ 5.3:1 on panels) |
| `--amber` | #F5A524 | work-light accent, primary CTA, focus ring (9.8:1 either way with film) |
| `--ok` | #7FD18B | "open now" lamp |

- **Type:** Unbounded (display; wide, engineered), Hanken Grotesk (body), JetBrains Mono 500 (slates, timecode, buttons). All OFL, self-hosted, embedded in the stylesheet.
- **Grid:** full-bleed stage; content max 1520 px with fluid side padding; centered credits; 7-column film strip (vertical strip on phones).
- **Shape language:** hard 90° edges (flight-case hardware), 1 px hairlines, small amber "LED" squares as the only ornament.

## Storytelling (one page)

SC.01 Under the light (hero render, name, directions, live status, Chicago timecode) → SC.02 The work (end-credits list: services, pricing model, location, showtimes) → SC.03 Hours (film strip, today lit) → SC.04 Location (huge address, 3 navigation apps, Google Map in a viewfinder frame) → SC.05 Questions → End card footer.

## Motion

- **Loader — "bay lights":** 16 LED segments in 4 groups, each group lit only by a real event (DOM parsed, fonts ready, first WebGL frame, window load), then two shutters open like a bay door. ≤ 3 s cap, first visit per session only, skipped for reduced motion, hidden without JS.
- **Hero:** lamp switches on after the loader; follows the pointer on desktop, slow detailer's pass on touch (tap to place the lamp); split line drag / arrow keys. Paused off-screen; one still frame with reduced motion.
- **Elsewhere:** restrained — credits rows rise in, hero copy enters once (first visit only, so repeat-visit LCP is immediate), status lamp breathes.

## Privacy notice (art-directed)

A "subtitle bar" in the film language: `[ Privacy ] No trackers on this site`. US opt-out model for the only third party (Google Map): "Keep map on" / "Turn map off" are identical buttons, "Manage" opens a dialog, "Privacy choices" in the footer, Global Privacy Control respected, choice persisted in localStorage.
