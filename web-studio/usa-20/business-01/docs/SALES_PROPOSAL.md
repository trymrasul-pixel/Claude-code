# Sales package — The Custom Edge

## Business details (see RESEARCH.md for sources and caveats)
- **Name:** The Custom Edge (listed as "H M Custom Edge" on Booksy/MapQuest)
- **Address:** 2613 Weisenberger St, Suite 146 (⚠️ Booksy: 152), Fort Worth, TX 76107 — Salon & Spa Galleria building
- **Website:** none found (Dec 6, 2026); bookings via Goldie and Booksy
- **Phone:** (682) 521-4129 (single source: MapQuest)
- **Email / Instagram from the lead:** `thecustomedge74@gmail.com`, `@h.m.customedge` — **not confirmed** by any public source. Do not use them until the owner confirms.

## What the site does for the business
1. **Turns visitors into bookings** — "Book online" (the owner's own Goldie page) and "Call" in the hero, header, price card, menu and footer.
2. **Sells precision without photos** — *Plate I. The edge*: visitors line up an engraved head of hair with their finger or mouse; a tailor's chalk line measures it in inches. Memorable in a second, nothing like a template barber site.
3. **Answers the usual questions** — prices and times, what's included, cancellation, hours with a live "open now" status, one-tap directions and a real Google Map.
4. **Shows up in Google** — titles, descriptions, HairSalon structured data with hours and booking action; sitemap at launch.
5. **Respects visitors** — no tracking or ad cookies; the map can be turned off.
6. **Cheap to own** — static files, free hosting tier, no monthly software.

Pages: one-page home (The edge · The appointment · Prices · Hours & map · Questions) · Privacy & cookies · Accessibility · 404.

## Suggested price
| Option | Price | Includes |
|---|---|---|
| **Website, handed over** (recommended) | **$950 one-time** (floor ≈ $750) | Final edits with the owner's confirmed details; launch on the owner's domain; Google Business Profile + Goldie/Booksy link-up; full source & files |
| Care plan (optional) | $29 / month | Hosting setup & monitoring, up to 30 min of edits per month (prices, hours, holiday notice) |
| Add-ons | $120–$300 each | Photo gallery from the owner's photos, Instagram feed link block, Spanish version |

Owner's running costs if self-hosted: domain ≈ $12–25 / year; hosting $0 on Cloudflare Pages / Netlify free tiers. Pricing reflects a one-chair suite business.

## Outreach (English) — manual only
Rules: present it honestly as an **independently made website that is for sale**; never imply you work for or with the business. **No automated calls or texts** (TCPA), no robocalls, no bulk messages. Call or visit manually, during business hours, once; if they say no, stop. If email is used after the owner confirms an address, follow **CAN-SPAM** (truthful subject and sender, your physical mailing address, a clear way to opt out, honour it within 10 business days). Never publish the site as their official website without written permission. Nothing was sent by this build.

**Best channel:** a short manual phone call to (682) 521-4129 at a quiet time, or a printed one-page letter left at the suite. Do **not** book an appointment just to pitch — it takes a paid slot from a one-chair business.

### Phone (30 seconds)
> Hi, is this The Custom Edge? My name is [Name], I'm a web designer. I noticed you don't have a website — just the booking page — so on my own time I designed one for you. It's finished and private; nothing is online under your name. It shows your prices, hours with a live "open now", one-tap booking and directions. Could I text or email you a private link to look at, no obligation? … Great, what's the best number or email? Thank you.

### Short letter / email (only to an address the owner gives you)
> **Subject: A finished website for The Custom Edge — yours if you want it**
>
> Hello,
>
> I'm [Name], a web designer. I noticed The Custom Edge doesn't have a website of its own, so I designed and built one independently. It's complete and private — not published, and not connected to your business unless you decide to buy it.
>
> It opens with an interactive engraving of hair that visitors "line up" with a tailor's chalk line — a quick way to say *precision* without stock photos. It lists your prices and times, explains what's included with every appointment, shows your hours with a live "open now" status, and puts "Book online" (your Goldie page) and "Call" one tap away. No ads, no tracking, fast on phones, and set up for Google search.
>
> Before launch I'd confirm your suite number, phone, hours and prices with you, then put it live on your own web address. The price is $950 including launch; you own the site and all files.
>
> Private preview: [private link]
>
> Thank you for your time,
> [Name] · [Business name] · [Physical mailing address] · [Phone]
> If you'd rather not hear from me again, just reply "no thanks" and I won't contact you again.

## Presentation
- **On a device:** open `dist/index.html` directly (works from disk; the map needs internet) or `npm run preview`.
- **Private online preview:** Cloudflare Pages + Cloudflare Access (email-gated) or Netlify password protection. The preview build ships `noindex`, a disallow-all `robots.txt` and a visible "independent design preview" ribbon — `noindex` is not privacy, so use access control.

## Hosting & hand-over
1. Owner confirms facts (OWNER_ACTIONS.md).
2. Domain and hosting in **the owner's name** — the studio buys nothing.
3. `SITE_URL=https://their-domain npm run build:launch` → removes ribbon & noindex, adds canonical/OG, sitemap, indexable robots.txt. Upload `dist/` (or the Cloudflare Pages zip).
4. Add the URL to Google Business Profile, Goldie and Booksy.
5. Transfer: source zip, account access, this documentation. Full ownership and copyright of the site code and illustration go to the owner on payment; fonts stay under their OFL licences.
