# Design — The Custom Edge

## Brief analysis
One stylist, one chair in a salon suite. 20 years; men's hair specialist; "any cut you like, to fit your style". Unhurried 45-minute appointment with shampoo, style and a drink. Transparent online prices. Audience: men who want precision and a stylist who listens. Business goal: more **online bookings** and **calls**, fewer "where are you / are you open" questions. No photos available → the site must sell precision without photography.

## Three concepts explored

1. **"Cut to fit" — a tailor's order book** *(chosen)*. Pattern-paper grid, ink, oxblood strop leather, brass rules. Numbered plates (I–V) like an engraved trade manual. Hero: *Plate I. The edge* — a live engraving of hair that the visitor lines up with their pointer; a tailor's chalk line reads the length in inches. Appointment as a tape measure (0 → 45 min), prices as a stitched card, hours as a ledger.
   *Why:* expresses "custom" + "edge" literally, needs no photos, is interactive in one second, fits "vintage craft editorial" without barber clichés.
2. **"Fort Worth Sign Shop"** — hand-painted sign letters, Western slab type, shop-window gold leaf. Rejected: drifts into cowboy/barber cliché and competes with local "hip barber" sites.
3. **"Mirror"** — a minimal mono site built around a round barber's mirror with reflections. Rejected: abstract, harder to make useful, and too close to a generic luxury-salon template.

## System
- **Type:** Fraunces (variable, opsz + italic) for display — soft, old-style, with "wonky" italics that feel hand-cut; Schibsted Grotesk for UI and body; IBM Plex Mono 500 for labels, hours and measurements. All OFL, self-hosted, embedded.
- **Colour:** paper `#efe8dc` · paper-2 `#e5dccb` · paper-3 `#f8f4ec` · ink `#1d1a16` · ink-2 `#463f36` (8.5:1) · ink-3 `#5f564a` (5.9:1 paper / 5.3:1 paper-2) · oxblood `#6e261c` (8.8:1) · brass `#9a7637` (decorative rules only).
- **Grid:** 12-col feel with a 7/5 hero split; 32 px pattern-paper grid background; square, cut corners (no rounded radii).
- **Motifs:** rulers, chalk line, tape marks, stitched seams (dashed inset on button hover), ledger leaders, a claim-ticket privacy notice.
- **Motion verb:** *to cut.* Loader inks 4 tape marks for 4 real readiness steps (DOM, fonts, plate's first frame, window load), then an oxblood line cuts through the wordmark and the card lifts away. First visit per session only; 3 s cap; reduced motion → none.
- **Hero interaction:** Canvas 2D, ~1,000 strands in two layers; pointer trims to its height, clippings fall, fresh tips flash oxblood, hair slowly regrows. Demo pass on reveal; touch devices repeat it every 9 s until touched. Reduced motion → a still plate with the left half lined up; no loop. Paused off-screen.
- **Privacy notice:** a claim ticket ("No. 001") with a perforated stub; equal-weight "Keep map on" / "Turn map off" and "Manage".

## Sections
I The edge (hero) · II The appointment (tape) · III The price card · IV Weisenberger Street (ledger hours + live status + Google Map) · V Questions · footer wordmark. Plus Privacy & cookies, Accessibility, 404 ("Cut a little too short.").

## Self-critique (scores after refinement)
Originality 9 · Visual taste 9 · Composition 9 · Typography 9.5 · Brand relevance 9 · Emotional impact 9 · UX 9 · Technical quality 9.5 · Responsiveness 9 · Performance 9.5.
Refinements made: denser engraving tone at the hair roots; consent card narrowed and single-row actions so it never covers the hero CTAs on phones; mobile tape label "45 min" stacked to avoid overlap; reduced-motion still no longer shows floating clippings or red tips.
