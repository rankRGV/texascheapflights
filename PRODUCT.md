# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**First: Texans who live near a smaller airport.** The Rio Grande Valley, Laredo, El Paso and places like them. They want to travel, they watch what it costs, and many assume flying from home is too expensive or that the good fares are only in Dallas and Houston. They are usually on a phone. (Eddie, 2026-12-29)

Their job here: find out what flights from their own airport really cost, and hear about the next good fare without having to look for it.

**Second: everyone else in Texas.** Dallas, Houston, Austin and San Antonio are welcome and get the same service. When a page has to choose, it speaks to the smaller airport first.

## Product Purpose

A free email with good fares from the reader's own airport. Software searches Google Flights every morning, and Eddie reviews every email before it goes out. The site turns a visitor into a subscriber who picked an airport.

**Success in 2027 is a growing list of people who open the emails and book fares.** Money comes later. (Eddie, 2026-12-29) Page views, followers and the number of fares found are not success.

## Positioning

- Built around the 19 Texas airports the site covers, with the smaller ones treated as the main audience.
- Made by a person from the Valley who signs his name to it.
- It says plainly when a fare is probably gone, when an airport doesn't get many deals, and when there is nothing worth sending.
- It shows its own record: every public fare is saved with the day it was found.

## Operating Context

- **Entry:** Google searches that land on airport, fare and blog pages, plus the Facebook and Instagram pages.
- **Signup:** pick an airport, leave an email, land on the welcome page, get a welcome email.
- **Weekly email:** Discord posts a review link on Thursdays. Nothing sends until Eddie approves it. Up to five fares. A week with nothing good is skipped.
- **Rare fare alert:** offered to Eddie when a fare is 70% or more below Google's average, or scores 9 or higher when there is no average. At most one alert per person every seven days, also approved by Eddie.
- **Booking:** always happens somewhere else. The site never handles payment.
- New features have to run without daily care.

## Capabilities and Constraints

**Airports**
- "Nearby" means within about 160 miles, or roughly a three hour drive. The list lives in `src/lib/regions.ts` and the pages and emails must both use it.
- El Paso has no airport that close. Never tell an El Paso reader that nearby airports are included.
- The reader's own airport comes first in every email, including the subject line.

**Prices**
- Every fare shown comes from the database, with the airline and the day it was found.
- **"Google's average"** is the price Google gave for that trip. Show it only when Google gave one. Never calculate a stand-in.
- **"Usually"** is only for the middle price of the fares this site has found, and the page must say so. Never use it for Google's number.
- Prices are round trip. Bags and seats can cost extra, and pages that show prices to compare say so.
- A fare older than three weeks is "probably gone." A fare whose travel date has passed is "gone."
- Homepage and guide fares stop at $350.

**Privacy**
- The settings page (`/manage-subscription`) must never load analytics. Its address holds a private code.
- Email addresses are never sold and never sent to analytics.
- A signup counts only when it is saved in the database. Never show success for one that wasn't.

**Not offered yet**
- Points and award deals. The answer is "not yet." Eddie plans to add them later.

**Undecided**
- When points deals start, and what they look like.
- Whether to show the site's own price range beside Google's average when the two disagree. Example: Brownsville to Orlando is $374 by Google and $118 to $158 in our own finds.
## Brand Commitments

- **Name:** Texas Cheap Flights. Founder shown by first name: Eddie.
- **Voice:** a friend who saw a good fare. Plain words, short sentences, contractions, real numbers. It sounds like a text, not a travel ad.
- **"I" and "we":** "I" when Eddie tells his own story or signs the page. "We" for the service.
- **Words to use:** fare, trip, airport, "we found it," "it may be gone," "the good fares."
- **Words to avoid:** hack, glitch, intel, algorithm, AI scout, unicorn, sweet spot, savvy, unlock, exclusive, "don't miss out." `test-guides.mjs` blocks many of these.
- No em dashes, no fake urgency, no countdowns, no exclamation marks.
- **Logo:** `public/logo.svg` on dark, `public/logo-light.svg` on light. Gold Texas with a navy airplane.
- The footer credit "Local SEO by RankRGV" stays.

## Evidence on Hand

- The fare database, with public fares since March 2026.
- Google's average for trips where Google gave one.
- Eddie's story, confirmed by him: born and raised in the Valley, friends paying $250 a night at South Padre, $800 flights he was booking for 15,000 points.
- The family Hawaii trip, with a real receipt: `public/blog/hawaii-southwest/sat-lih-receipt.png`.
- Airport facts in `src/data/airport-guides.ts`, each with the date it was checked.

**Not on hand, so never invent it:** testimonials, subscriber counts, money saved by readers, press mentions, awards, a team, or a guarantee. There is no photo of Eddie on the site yet.

## Product Principles

1. **Their airport first.** The reader should see their own city before anything else. A great fare from Dallas is not a win for someone in Laredo.
2. **Say the part that hurts.** If it's probably gone, say so. If their airport is a hard one, say so. That honesty is why someone trusts the next email.
3. **One real fare beats a claim.** Show a price with its airline and date. Leave out any sentence that only says the deals are great.
4. **Ask for one thing.** An airport and an email. Every page has a clear way to do that near the top.
5. **Silence is better than filler.** Skip the week, the section or the page when there's nothing good to put in it.

## Accessibility & Inclusion

The working target is WCAG 2.2 AA. Already in place and to be kept: visible keyboard focus, labelled fields, errors tied to their field, reduced motion support, 16px or larger form text, and main tap targets around 44px on phones. The page must still make sense when the 3D map can't run.
