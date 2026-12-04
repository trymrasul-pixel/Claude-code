# Research report — business-03: Ultrashine Hand Car Wash & Detailing

Research date: **December 4, 2026**. Method: web search (several independent queries). **Direct page fetching was blocked** by this build environment's network policy (DNS refused for yelp.com, birdeye.com, finddax.com, checkbook.org, maps.apple.com, loc8nearme.com, wheree.com, ctmobi.com). Facts below come from search-result extracts of those pages, cross-checked between sources. Nothing was confirmed by phone or in person.

**Status legend:** ✅ consistent across ≥2 independent sources · ⚠️ single source or sources conflict · ❌ not found

## Identity

| Fact | Value | Status | Sources |
|---|---|---|---|
| Name | Ultrashine Hand Car Wash & Detailing (also listed as "Ultra Shine Hand Car Wash", "Ultrashine Car Wash"; Yellow Pages misspells "Altra Shine") | ✅ | Yelp, Birdeye, Checkbook, Waze, Loc8NearMe, Wheree, Apple Maps |
| Address | 4558 N Elston Ave, Chicago, IL 60630 | ✅ | Yelp, Checkbook, Waze, ctMobi, Loc8NearMe |
| Phone | (773) 283-0300 | ✅ | Checkbook, Yelp (via search), Wheree |
| Category | Car wash / auto detailing | ✅ | Yelp, Wheree |
| Operating | Yelp listing updated July 2026 with current hours; reviews continue to appear | ✅ (likely operating) | Yelp |
| Official website | None found in any search; the lead came from a "businesses without website" list | ✅ (no site found) | all searches; finddax list (could not be opened) |
| Instagram / Facebook | None found | ❌ | search "ultrashine hand car wash chicago instagram facebook" |
| Email | None found | ❌ | — |

## Opening hours

| Day | Used on site | Source |
|---|---|---|
| Mon–Thu | 8:00 AM – 7:00 PM | Yelp (updated July 2026) |
| Fri–Sat | 8:00 AM – 7:45 PM | Yelp (updated July 2026) |
| Sun | 8:00 AM – 6:00 PM | Yelp (July 2026) **and** Waze — agree |

⚠️ **Conflict:** an older Yelp snapshot (Aug 2025) and other directories list a **7:00 AM** weekday opening. The most recent listing was used. **Owner must confirm before launch.** Hours live in `src/js/hours.js`, `partials/hours.html`, the footer partial, the FAQ answers and `partials/schema.html`.

## Services (as publicly listed)

| Service | Status | Source |
|---|---|---|
| Hand washing | ✅ | Yelp, business name |
| Wheel & rim detailing | ⚠️ | Yelp amenities |
| Interior detailing (cupholders, doors, mats, interior areas) | ⚠️ | Yelp amenities; third-party listing description |
| Full detail | ⚠️ | one ctMobi review mentions a full detail |
| "Touchless washing" | ⚠️ not used | Yelp attribute only; unclear for a hand wash — **ask owner** |

## Prices

❌ **No published price list.** One customer review (ctMobi, undated in extract) mentions "$139 per car" for a full detail — a single anecdote, **not used on the site**. The site uses a "quoted by vehicle — call" model and is built so an owner-approved price list can drop into the service spec rows.

## Reputation (not displayed on the site)

- Birdeye: 4.1★ / 321 reviews (search extract) ⚠️
- Yelp: 4.1★ / 46 reviews (search extract, July 2026) ⚠️
- Checkbook: 2 ratings (2020, 2023); comment: "They were very fast and efficient. My car looked great!"

Ratings and review quotes were **deliberately left off the website**: they could not be verified first-hand and third-party review text needs permission. Recommended for launch: link to the owner's Google Business Profile reviews.

## Audience & positioning (analysis)

- Neighborhood hand car wash on Chicago's Northwest Side (60630). Customers: local commuters and families, rideshare drivers, people who want a hand wash and interior clean-out rather than a tunnel wash.
- Seasonal triggers: winter road salt, spring pollen, summer bugs, autumn leaves — used as copy.
- Conversion = **phone call** and **walk-in**. No online booking exists. So: phone in the header on every page, click-to-call primary CTA, live open/closed status in Chicago time, one-tap directions in three map apps.

## Nearby competitors (from Checkbook search extracts)

Perfect Car Wash & Detailing (5525 N Northwest Hwy), Splash Hand Car Wash & Detail (5108 N Milwaukee Ave), a hand wash at 4454 N Elston Ave, Norwood Hand Car Wash & Detailing (6190 N Northwest Hwy). No competitor price menus were found. Opportunity: none of the results showed a strong web presence — a fast, clear site with live hours is a differentiator in local search.

## Sources (accessed Dec 4, 2026 via search; direct fetch blocked)

- https://www.yelp.com/biz/ultra-shine-hand-car-wash-chicago
- https://www.yelp.ca/biz/ultra-shine-hand-car-wash-chicago
- https://reviews.birdeye.com/ultra-shine-hand-car-wash-156057244707853
- https://www.checkbook.org/il/chicago/car-washes/ultrashine-hand-car-wash/bfz5u
- https://www.waze.com/live-map/directions/ultrashine-hand-car-wash-and-detailing-n-elston-ave-4558-chicago?to=place.w.178454948.1784352868.2772609
- https://maps.apple.com/place?place-id=I848BC81F28532222
- https://www.loc8nearme.com/illinois/chicago/ultra-shine-hand-car-wash/4587783/
- https://ultrashine-hand-car-wash-and-detailing.wheree.com/
- https://www.ctmobi.com/listing/8276493/ultra-shine-hand-car-wash
- https://www.yellowpages.com/chicago-il/mip/altra-shine-hand-car-wash-detailing-533575112
- Lead list (not openable here): https://finddax.com/en/businesses-without-website/chicago

## What still needs human verification

1. Call (773) 283-0300 or visit: confirm the business is operating, the name spelling the owner prefers ("Ultrashine" vs "Ultra Shine"), hours, services, and that it truly has no website.
2. Get the owner's price list (optional), real photos, payment methods, holiday hours.
