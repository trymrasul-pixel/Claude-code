# Sales package — DC Auto Spa & Detailing

## Verified business details (see RESEARCH.md for sources and caveats)

- **Name:** DC Auto Spa & Detailing
- **Address:** 5835 W Grand Ave, Chicago, IL 60639 (Belmont Central)
- **Website:** none found (Dec 4, 2026)
- **Phone / email / social handle:** none found publicly → outreach **in person** or by **mailed letter** to the address

## What the site does for the business

1. **Shows the work without a single stock photo** — an interactive "inspection light" render: visitors drag a line between a swirled, dusty, filmed finish and a mirror finish. It says "detailing" in one second.
2. **Answers "Are you open?"** — live open/closed status in Chicago time, today highlighted in the hours strip.
3. **One tap to get there** — Google Maps, Apple Maps and Waze on every screen; the address is the headline of its own section.
4. **Shows up properly in Google** — titles, descriptions, AutoWash structured data with hours, sitemap for the real domain at launch.
5. **Looks like a serious detailer** — cinematic, custom design; nothing like a template.
6. **Respects visitors** — no tracking or ad cookies; the only third party is the Google Map, which visitors can switch off.
7. **Cheap to own** — static files, free hosting tier, nothing to update.

Pages: one-page home (Under the light · The work · Hours · Location · Questions) · Privacy & cookies · Accessibility · 404.

## Suggested price

| Option | Price | Includes |
|---|---|---|
| **Website, handed over** (recommended) | **$1,450 one-time** (floor ≈ $1,100) | Final edits with the owner's phone, hours, services and any prices; launch on the owner's domain; Google Business Profile link-up; full source & files |
| Care plan (optional) | $39 / month | Hosting setup & monitoring, up to 30 min of edits per month, holiday-hours banner |
| Add-ons | $150–$400 each | Before/after photo gallery from the owner's photos, price list, booking link/embed, Spanish version |

Owner's running costs if self-hosted: domain ≈ $12–25 / year; hosting $0 on Cloudflare Pages / Netlify free tiers.

## Outreach (English)

Rules: present it honestly as an **independently made website that is for sale**. No implied relationship, no use of their name to contact others, no automated calls/texts (TCPA), no unsolicited faxes; if email is used later, follow CAN-SPAM (real sender, physical address, opt-out). Never publish it as their official site without written permission. No phone or email was found, so nothing should be sent electronically until the owner provides a contact.

### In person (best fit — walk in during a quiet hour)

> Hi — is the owner or manager around? I'm a web designer here in Chicago. I noticed DC Auto Spa doesn't have a website, so on my own time I built one for you — it's finished, I can show you on my phone right now. It has a little interactive "before and after under the inspection light", your hours with a live "open now" sign, and one-tap directions. It isn't online anywhere and I haven't used your name publicly. If you like it, it's yours for $1,450 including putting it live on your own web address. If not, no problem — thanks for your time.

### Short letter (mail to the address, or hand over with a printed screenshot)

> **Subject: A finished website for DC Auto Spa & Detailing — yours if you want it**
>
> Hello,
>
> I'm a Chicago-based web designer. I noticed that DC Auto Spa & Detailing doesn't have a website, so I designed and built one independently. It's complete and private — not published, and not connected to your business in any way unless you decide to buy it.
>
> It opens with an interactive scene of a car door under a detailer's inspection light: drag the line and the swirls, dust and road film disappear. It shows your hours with a live "open now" status, gives drivers one-tap directions in Google Maps, Apple Maps or Waze, loads fast, has no ads or tracking, and is set up for Google search.
>
> Before it goes live I'd add your phone number and confirm your hours, services and any prices with you, then launch it on your own web address. The price is $1,450, including launch. You'd own the site and all the files.
>
> I'd be glad to show it to you at the bay — it takes five minutes. You can reach me at [phone] / [email].
>
> Thank you,
> [Name] · [Business name, if any] · [Mailing address]

## Presentation

No public link was created: a public site that looks like the business's official website without permission would be misleading.
- **On a device:** open `dist/index.html` directly (works from disk; the Google Map needs internet) or `npm run preview`.
- **Private online preview (optional):** Cloudflare Pages + Cloudflare Access (email-gated), or Netlify with password protection. The preview build already ships `noindex`, a disallow-all `robots.txt` and a visible "independent design preview" ribbon — but `noindex` is not privacy; use access control.

## Hand-over

1. Owner confirms facts → update the files listed in OWNER_ACTIONS.md (phone first).
2. Owner buys a domain in **their own name**.
3. Hosting account in **their** name (Cloudflare Pages or Netlify free tier).
4. `PREVIEW=false SITE_URL=https://their-domain npm run build:launch` → removes ribbon & noindex, adds canonical/OG URLs, sitemap and indexable robots.txt. Upload `dist/`.
5. Add the URL to their Google Business Profile; submit the sitemap in Search Console (owner's account).
6. Hand over source zip, accounts, documentation.
