# Research report — business-04: DC Auto Spa & Detailing

Date: December 4, 2026. Method: web search only (this cloud environment blocks direct page loads of Yelp, Google Maps and most directories, so listings were read from search-result extracts). Nothing below was verified by phone or in person.

## Verified facts

| Fact | Value | Evidence | Confidence |
|---|---|---|---|
| Name | **DC Auto Spa & Detailing** | Yelp listing (search extract: "Dc Auto Spa & Detailing · 5835 W Grand Ave · Belmont Central"); car-wash directory | High |
| Address | **5835 W Grand Ave, Chicago, IL 60639** (Belmont Central) | Yelp + car-wash directory + the business's own social posts are reported to use it | High |
| Category | Car wash / hand wash; auto detailing | Yelp categories (car wash, auto detailing) | High |
| Hours | **Mon–Sat 8 AM – 7 PM, Sunday closed** | One directory only (carwashfinder-us.com Chicago list) | **Medium — owner must confirm** |
| Website | **None found** | No own domain in any result; Dec 4, 2026 search returned only directory listings | High |
| Phone | **Not found** | No source gave a number for this business | — |
| Email / booking | Not found | — | — |
| Rating | 5.0 from 15 reviews on Yelp (search extract) | **Not shown on the site**: third-party, unverified, changes over time | — |

## Do not confuse

- **Better West Auto Repair** shares the address 5835 W Grand Ave and has its own phone number. That number belongs to the repair shop and is **not used anywhere** on this site.
- **Grand & Western Auto Spa and Detailing** (2427 W Grand Ave) is a different, now-closed business.
- **Auto Spa** (other Chicago car washes with "Auto Spa" in the name) are unrelated.

## Consequences for the build

- No phone number → the primary call-to-action is **directions** (Google Maps / Apple Maps / Waze), plus live open/closed status. A click-to-call button is documented as owner-dependent (OWNER_ACTIONS.md).
- No prices, team names, history, reviews or photos were found → none are invented. Prices are described as "quoted at the bay", services kept to the two categories Yelp lists.
- Hours drive the live status and JSON-LD; they come from one source, so they are flagged as a must-confirm item.

## Audience & positioning (analysis)

- Neighbourhood customers in Belmont Central / Montclare / Galewood and Grand Ave commuters; mostly on phones, often deciding while driving past ("Are they open? How do I get in?").
- Competitors on Grand Ave and Belmont are mostly directory listings without real sites — a fast, distinctive site with live status and one-tap directions is a clear differentiator.
- Brand cue in the name: "Auto **Spa** & **Detailing**" — care and finish, not a tunnel wash. The design therefore sells *the finish under the light*, not speed or price.

## Sources

- Yelp — car washes near Grand & Central (lists "Dc Auto Spa & Detailing, 5835 W Grand Ave, Belmont Central"): https://www.yelp.com/search?cflt=carwash&find_near=grand-and-central-hand-car-wash-chicago
- Yelp — auto detailing near Chicago, IL 60639: https://www.yelp.com/search?amp=&cflt=auto_detailing&find_loc=Chicago%2C+IL+60639
- Car-wash directory, Chicago (hours Mon–Sat 8–7, Sun closed): https://carwashfinder-us.com/city/chicago-il/
- Lead list of Chicago businesses without a website (origin of the lead): https://finddax.com/en/businesses-without-website/chicago
- Same-address business (not used): https://www.yelp.com/biz/better-west-auto-repair-chicago · https://www.mechanicadvisor.com/il/chicago/better-west-auto-repair
- Different, closed business with a similar name: https://www.yelp.com/biz/grand-and-western-auto-spa-and-detailing-chicago-3
