# Sales package — Ultrashine Hand Car Wash & Detailing

## Verified business details (see RESEARCH.md for sources and caveats)

- **Name:** Ultrashine Hand Car Wash & Detailing (listed also as "Ultra Shine Hand Car Wash")
- **Address:** 4558 N Elston Ave, Chicago, IL 60630
- **Phone:** (773) 283-0300 (public business listing)
- **Website:** none found (Dec 4, 2026)
- **Email / social:** none found → outreach in person, by phone, or by mailed letter

## What the site does for the business

1. **Answers "Are you open?" instantly** — live open/closed status in Chicago time on every page.
2. **One tap to call** — phone number in the header of every page; large call buttons on mobile.
3. **One tap to navigate** — Google Maps, Apple Maps and Waze buttons.
4. **Shows up properly in Google** — page titles, descriptions, LocalBusiness (AutoWash) structured data with hours, sitemap generation for the real domain.
5. **Looks like a serious business** — a custom design, not a template: interactive water-bead render, Chicago typography, fast loading (~220 kB total, no tracking).
6. **Real Google Map, no tracking** — your location on a live Google Map on the home and directions pages; no cookies or analytics of the site's own, and visitors can switch the map off.
7. **Easy to keep** — static files, free or near-free hosting, no plugins to update.

Pages: Home · Services · Hours & directions + FAQ · Privacy & cookies · Accessibility · 404.

## Suggested price

| Option | Price | Includes |
|---|---|---|
| **Website, handed over** (recommended) | **$1,450 one-time** (negotiation floor ≈ $1,100) | Final edits with owner's real hours/services/prices, launch on owner's domain, Google Business Profile link-up, full source code & files |
| Care plan (optional) | $39 / month | Hosting setup & monitoring, up to 30 min of text/hours edits per month, seasonal banner (e.g., holiday hours) |
| Add-ons | $150–$400 each | Photo gallery from owner's photos, price-list page, online booking integration, Spanish-language version |

Owner's own running costs if self-hosted: domain ≈ $12–25 / year; hosting $0 on Netlify / Cloudflare Pages free tiers.

Rationale: Chicago small-business brochure sites commonly sell from roughly $1k–$3k; this one is finished, custom and needs only owner confirmations, so it is priced to be an easy yes for a single-location car wash.

## Outreach (English)

Rules: present it honestly as an **independently made website that is available to buy**. Don't imply any prior relationship, don't use their name to contact others, no automated calls or texts (TCPA), no unsolicited faxes. If emailing later, follow CAN-SPAM (real sender, physical address, opt-out). Never publish the site as theirs without written permission.

### In person (best fit for a walk-in business)

> Hi — is the owner or manager around? I'm a web designer here in Chicago. I noticed Ultrashine doesn't have a website, so on my own time I built one for you — it's finished, I can show it on my phone right now. It shows your hours with a live "open now" sign, one-tap calling and directions, and your services. It isn't online anywhere and I haven't used your name publicly. If you like it, it's yours for $1,450 including putting it live on your own web address. If not, no problem at all — thanks for your time.

### Phone (one call, during a quiet hour)

> Hi, my name is [your name]. I'm a local web designer — quick question for the owner, it'll take one minute. I've built a complete website for Ultrashine on my own initiative; it's not published anywhere. Could I drop by and show you on my phone, or send it to an email you prefer? There's no obligation.

### Short letter (mail or hand over with a printed screenshot)

> **Subject: A finished website for Ultrashine — yours if you want it**
>
> Hello,
>
> I'm a Chicago-based web designer. I noticed that Ultrashine Hand Car Wash & Detailing doesn't have a website, so I designed and built one independently. It's complete and private — not published, and not connected to your business in any way unless you decide to buy it.
>
> What it does: shows your hours with a live "open now" status, puts your phone number one tap away on every page, gives drivers directions in Google Maps, Apple Maps or Waze, and lists your services — exterior hand wash, wheels and rims, interior detailing and full details. It loads fast, has no ads or tracking, and is set up for Google search.
>
> Before it goes live I'd confirm your hours, services and any prices with you, then launch it on your own web address. The price is $1,450, including launch. You'd own the site and all the files.
>
> I'd be happy to show it to you in person at the bay — it takes five minutes. You can reach me at [phone] / [email].
>
> Thank you,
> [Name] · [Business name, if any] · [Mailing address]

## Presentation link

No public link was created: publishing a site that looks like the business's official website without permission would be misleading. To present:
- **On a device:** `npm run build && npm run preview`, open on a laptop/tablet, or copy `dist/` to the phone-friendly local server of your choice.
- **Private online preview (optional):** Cloudflare Pages + Cloudflare Access (email-gated) or Netlify with password protection (paid plans). The preview build already ships `noindex`, a disallow-all `robots.txt`, and a visible "independent design preview" ribbon — but `noindex` is **not** privacy; use access control.

## Hand-over / transfer

1. Owner confirms facts → update files listed in OWNER_ACTIONS.md.
2. Owner buys a domain in **their own name** (Namecheap, Cloudflare, Google/Squarespace Domains…).
3. Create a hosting account in **their** name (Netlify or Cloudflare Pages free tier). Deploy `dist/` or connect the repository.
4. Build with `PREVIEW=false SITE_URL=https://their-domain npm run build:launch` → removes ribbon & noindex, adds canonical/OG URLs, sitemap and indexable robots.txt.
5. Add the URL to their Google Business Profile; submit sitemap in Google Search Console (owner's account).
6. Hand over: source zip, account access, this documentation.
