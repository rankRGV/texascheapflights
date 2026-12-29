---
name: Texas Cheap Flights
description: A friend who found a fare, set in Texas gold, ink navy and cream.
colors:
  texas-gold: "#d4a843"
  gold-hover: "#e4bb58"
  gold-field: "#e0b551"
  gold-light: "#ffd467"
  pale-fare: "#fff3cf"
  big-sky: "#0369a1"
  sky-deep: "#07507f"
  sky-bright: "#0b76b0"
  rust: "#92400e"
  ink-navy: "#1b2a3d"
  soft-ink: "#4a5a6c"
  cream: "#f6efe1"
  paper: "#fffdf7"
  email-divider: "#dcd8cf"
typography:
  hero:
    fontFamily: "Satoshi, sans-serif"
    fontSize: "clamp(56px, min(8.3vw, 15.4vh), 148px)"
    fontWeight: 900
    lineHeight: 0.9
    letterSpacing: "-0.052em"
  page-title:
    fontFamily: "Satoshi, sans-serif"
    fontSize: "clamp(42px, 7vw, 92px)"
    fontWeight: 900
    lineHeight: 1.02
    letterSpacing: "-0.05em"
  section:
    fontFamily: "Satoshi, sans-serif"
    fontSize: "clamp(29px, 3.6vw, 44px)"
    fontWeight: 900
    lineHeight: 1.05
    letterSpacing: "-0.04em"
  title:
    fontFamily: "Satoshi, sans-serif"
    fontSize: "21px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  price:
    fontFamily: "Satoshi, sans-serif"
    fontSize: "clamp(27px, 3vw, 36px)"
    fontWeight: 900
    lineHeight: 1
    letterSpacing: "-0.045em"
  lead:
    fontFamily: "Outfit, system-ui, sans-serif"
    fontSize: "clamp(19px, 1.7vw, 22px)"
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: "Outfit, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: 1.6
  small:
    fontFamily: "Outfit, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  button: "14px"
  header-button: "12px"
  panel: "18px"
  email: "22px"
components:
  button-primary:
    backgroundColor: "{colors.texas-gold}"
    textColor: "{colors.ink-navy}"
    rounded: "{rounded.button}"
    padding: "18px 24px"
  button-primary-hover:
    backgroundColor: "{colors.gold-hover}"
    textColor: "{colors.ink-navy}"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.ink-navy}"
    rounded: "{rounded.button}"
    padding: "18px 24px"
  button-on-navy:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-navy}"
    rounded: "{rounded.button}"
    padding: "18px 24px"
  button-on-navy-hover:
    backgroundColor: "{colors.pale-fare}"
  header-signup:
    backgroundColor: "{colors.texas-gold}"
    textColor: "{colors.ink-navy}"
    rounded: "{rounded.header-button}"
    padding: "14px 18px"
  field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-navy}"
    rounded: "{rounded.button}"
    height: "58px"
  fare-tile:
    backgroundColor: "{colors.texas-gold}"
    textColor: "{colors.ink-navy}"
  fare-tile-under-100:
    backgroundColor: "{colors.pale-fare}"
    textColor: "{colors.ink-navy}"
---

# Design System: Texas Cheap Flights

## Overview

**Creative North Star: "The Friend Who Found a Fare"**

Someone from home texts you: "McAllen to Orlando. $86." That is the whole idea. The design says one real thing, says it big, and tells you when it might be gone. It is warm, plain and a little proud of Texas. (Eddie's pick, 2026-12-29)

The color comes from the logo and the trip itself: a gold Texas, a navy plane, a blue sky, and cream paper for reading. Sections are wide flat fields of one color, so the page feels confident without needing decoration. The heavy type does the talking, and the prices are the pictures.

There are two settings. The homepage is the loud one, with full color fields and a map of Texas built from real fares. Every other page is the quiet one, with the same type and colors on cream and paper, laid out for reading.

This replaced the dark "Aviation Tech Luxury" look in December 2026. Don't bring back the near black backgrounds, glass panels or neon blue.

**Key Characteristics:**
- One real fare said very large
- Flat, full width color fields
- Heavy, tight Satoshi headings with friendly Outfit text
- The shape of Texas from the logo, used as the map
- Gold means "do this" or "this is a fare"

## Colors

Warm gold and cream against ink navy and a clear Texas sky.

### Primary
- **Texas Gold** (#d4a843): the main button, the airport picker and the shape of Texas. Hover is #e4bb58.
- **Gold Field** (#e0b551): a full width section background, a touch lighter so navy text sits well on it.

### Secondary
- **Big Sky** (#0369a1): links on light pages and the signup band at the bottom of every page. The homepage hero runs from Sky Deep (#07507f) through Big Sky to Sky Bright (#0b76b0).

### Tertiary
- **Rust** (#92400e): prices in page titles, airport names and post titles on cream or paper.
- **Gold Light** (#ffd467): the big price on blue, and the mark beside an error on blue. It is too pale for light backgrounds.
- **Pale Fare** (#fff3cf): fares under $100, everywhere they appear as a tile.

### Neutral
- **Ink Navy** (#1b2a3d): all text on light colors, the email section and the footer.
- **Soft Ink** (#4a5a6c): dates, airlines and notes on cream or paper.
- **Cream** (#f6efe1): page headers and warm sections.
- **Paper** (#fffdf7): the reading background, fields on blue, and text on blue or navy.

### Named Rules
**The Gold Means Go Rule.** Each screen has one solid gold button, and it is the thing we want the reader to do. A second choice gets the outlined button. The small header button is the only repeat.

**The Pale Tile Rule.** Pale tiles mean under $100 and nothing else.

**The Navy On Gold Rule.** Text on gold is always ink navy, never white.

## Typography

**Display Font:** Satoshi (with sans-serif)
**Body Font:** Outfit (with system-ui, sans-serif)

Satoshi at its heaviest weight is loud and friendly. Outfit is round and easy to read. Both are served from `public/fonts/`.

### Hierarchy
- **Hero** (900, 56 to 148px, line height 0.9): the homepage headline, and the fare that replaces it.
- **Page title** (900, 42 to 92px, line height 1.02): one per page.
- **Section** (900, 29 to 44px, line height 1.05): inner page headings. Homepage bands go larger, up to 132px, and the closing line up to 190px.
- **Title** (700, 21px, line height 1.25): list items and small headings.
- **Price** (900, 27 to 36px): fares in lists and tables. Always the heaviest thing in its row.
- **Lead** (400, 19 to 22px, line height 1.5): the one or two sentences under a page title.
- **Body** (400, 19px, 18px on phones, line height 1.6): reading text, no wider than 33em, about 75 characters.
- **Small** (400, 16px, never under 14px): dates, airlines and notes.

### Named Rules
**The Price Is The Picture Rule.** When a page has a real fare to lead with, the price is the largest or heaviest thing near it. Don't add a stock photo to do that job.

**The Say It Once Rule.** No small label above a heading. If the heading needs one, rewrite the heading.

**The Sentence Rule.** Headings and buttons use sentence case. Homepage headings end with a period, like a text message.

## Layout

- **Homepage:** full width bands with 4.4vw side padding (20px on phones) and 76 to 150px above and below. The hero fills the first screen, words left and Texas right. On phones the words come first until an airport is picked. Then a small Texas moves above the fare.
- **Inner pages:** a 1080px column with at least 20px on each side. On screens 900px and wider, section headings sit in a 300px column on the left with the answer on the right.
- **Page header:** cream band with the title, a lead, the buttons, and a small map with the airport marked.
- **Every inner page** has a signup in the header, and a blue signup band at the bottom. Fare, guide and past fare pages also have one near the top. Pages for people who already signed up have neither.
- **Breakpoints:** 900px for one column, 760px for phone spacing on inner pages, 560px for the phone header on the homepage.

### Named Rules
**The First Phone Screen Rule.** At 390px wide, a homepage visitor who picks an airport sees the fare, the email box and the button without scrolling.

**The Rows Not Boxes Rule.** Lists of fares, posts and facts are rows split by a thin line (1.5px, navy at 16%). Don't wrap each one in a card.

## Elevation & Depth

Flat. Depth comes from color fields meeting, not from shadows. Only things that are flying cast one: the map tiles and the plane.

### Shadow Vocabulary
- **Plane** (`filter: drop-shadow(0 14px 10px rgba(27,42,61,.35))`): the homepage plane only.
- **Tiles:** a soft shadow drawn on the map canvas.

### Named Rules
**The Only Planes Fly Rule.** No shadows on buttons, panels, headers, fields or the example email.

## Shapes

Soft corners on things you can use, straight edges on sections. Buttons and fields are 14px, the small header button 12px, reading panels and photos 14 to 18px, and the example email 22px. Fare tiles keep a ticket shape, about 1 by 0.62, with rounded corners.

Texas is always the outline from the logo, with airports placed by their real position. Use `TexasMap.astro`. Never swap in another drawing of the state.

## Components

### Buttons
Plain and sturdy, and they say what you get.
- **Primary:** gold with navy text (600, 18px, 18px 24px padding). Hover lightens. Homepage form buttons press in slightly.
- **Quiet:** clear with a 2px navy outline, for the second choice.
- **On navy:** paper with navy text.
- **Focus:** a 3px outline set 3px away, sky on light pages and white or the text color on dark ones.
- **Disabled:** faded to 60 to 70%.
- **Labels:** name the city and the result, like "Email me McAllen fares." Avoid "Submit," "Sign up" and "Learn more."

### Fields and pickers
- 14px corners, 54 to 58px tall, text 16px or larger so iPhones don't zoom.
- Every picker uses the same drawn arrow.
- **Error:** the line under the form says what went wrong and what to do, the field gets a gold ring, and the message clears once they type.
- The line under a signup form covers how often, which airports, "We don't sell your email address" and "Unsubscribe anytime."

### Navigation
- Past fares, Airport guides and Blog, in that order. The current page is underlined.
- Inner pages add the small gold "Get fares by email" button. On phones it sits beside the logo and the links drop below.

### Fare rows (`FareList.astro`)
City on the left with airline, travel dates and day found below it. Price on the right in heavy Satoshi. The whole row is the link.

### Fare tables
Three columns at most: the city, "Usually," and "Lowest." Numbers line up on the right. A note under the table explains "Usually" and says bags can cost extra.

### The fare map (signature)
The homepage Texas is built from real fares. Tapping a tile opens that fare and its airport. The tiles arrive once, the plane makes one short tour, and then everything comes to rest. After a pick, the plane parks beside the chosen fares, never on top of words. If 3D isn't available, a solid gold Texas takes its place.

### The price comparison (signature)
Two bars: Google's average in navy, what we found in pale gold, with lengths true to the numbers. Use it only with a real Google average.

### Emails
Cream background, paper card, navy text, gold button. Plain Arial or Helvetica, because many email apps ignore custom fonts.
- **Lead fare:** one blue panel (#0369a1) with the trip, the price in Gold Light and the only gold button. A fare over $350 never leads when there is a cheaper one.
- **Other fares:** rows split by a thin line (#dcd8cf), with a plain "Check price" link.
- **Sizes are fixed, not fluid:** lead price 68px, heading 32px, lead trip 25px, small heading 23px, row price 30px, row trip 18px, text 17px, details 15 to 16px, footer 14px.

## Do's and Don'ts

### Do:
- **Do** lead with one real fare: city, price, airline and the day we found it.
- **Do** keep one solid gold button per screen, plus the small one in the header.
- **Do** put text on gold in ink navy (#1b2a3d).
- **Do** use the logo's Texas for every map.
- **Do** let motion happen once and stop, and turn it off when the visitor asks for less motion.
- **Do** check new pages at 390px and 1440px wide before calling them done.

### Don't:
- **Don't** bring back near black backgrounds, glass panels, glows or neon blue.
- **Don't** put a small label above a heading.
- **Don't** put fares, posts or features in grids of matching cards.
- **Don't** use stock photos of planes, beaches or passports. Use a real fare, a map or Eddie's own photos.
- **Don't** add countdowns, "only 3 left" notes or flashing badges.
- **Don't** use emoji as icons.
- **Don't** use pale tiles (#fff3cf) for a fare of $100 or more.

The admin pages are private tools and keep their own older look.
