# Texas Cheap Flights — Agent Instructions

## Global Marketing Skills Path

**ALWAYS check `C:\Users\Eddie\.claude\skills\` FIRST for any marketing, copywriting, CRO, or UI/UX work.**

The following skills are available globally and should be loaded before doing any related work:

| Skill | Use When |
|-------|----------|
| `copywriting` | Writing or improving any page copy |
| `page-cro` | Optimizing pages for conversions |
| `marketing-psychology` | Applying behavioral psychology principles |
| `trust-psychology` | Building trust signals on conversion pages |
| `content-strategy` | Planning content structure and messaging |
| `copy-editing` | Polishing existing copy |
| `signup-flow-cro` | Optimizing subscription/waitlist forms |
| `email-sequence` | Writing email drip campaigns |
| `social-content` | Twitter/social media content |
| `ad-creative` | Ad copy and creatives |
| `launch-strategy` | Planning product launches |
| `ai-seo` | SEO-optimized content |
| `ui-ux-pro-max-skill` | Premium UI/UX upgrades |

**Path on this machine:** `C:\Users\Eddie\.claude\skills\`

## Project Overview

Texas Cheap Flights (`texascheapflights.com`) emails people good fares from their own Texas airport. It's free.

**Before changing any page, email or copy, read `PRODUCT.md` (who it's for, what we can claim, voice) and `DESIGN.md` (colors, type, components).** If another file disagrees with them, they win. `PROJECT_SUMMARY.md` and `blueprint.md` are old and use wording we no longer use.

## Tech Stack

- **Frontend**: Astro + Tailwind CSS (Satoshi/Outfit fonts), deployed on Vercel
- **Backend**: Supabase (PostgreSQL) for deal persistence + subscriber management
- **Email**: Resend (broadcasts + transactional)
- **AI**: Google Gemini (deal parsing and scoring)
- **Monitoring**: Google Flights via SerpAPI, RSS feeds
- **Scheduling**: n8n (external)

## Key Files

- `src/lib/engine.ts` — Core deal processing pipeline
- `src/lib/gemini.ts` — AI parsing
- `src/lib/supabase.ts` — DB client
- `src/pages/api/poll-rss.ts` — RSS ingestion
- `src/pages/api/scout.ts` — SerpAPI price monitoring
- `src/pages/api/ingest.ts` — Email webhook handler
- `src/pages/api/subscribe.ts` — Waitlist signup
- `src/pages/api/update-preferences.ts` — User preferences backend API
- `src/pages/manage-subscription.astro` — Email settings, opened with a private link. Never load analytics here.
- `src/lib/regions.ts` — Which airports count as nearby
- `src/lib/weekly-email.ts` — Weekly email and rare fare alert
- `src/pages/index.astro`, `src/scripts/home.js`, `src/styles/home.css` — Homepage
- `src/components/ReadPage.astro`, `src/styles/read.css` — Frame for every other public page
- `src/data/airport-guides.ts`, `src/data/blog.ts` — Guide and blog content

## Design System

See `DESIGN.md`. `GlobalNav`, `GlobalFooter` and `global.css` are only for the admin pages.

## Agent Reminders

- Load relevant global marketing skills before any conversion/copy work
- All backend env vars: `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `RESEND_API_KEY`, `GEMINI_API_KEY`, `DISCORD_WEBHOOK_URL`, `SERP_API_KEY`
- Fatigue check window: 7 days (score < 9)
- Texas airport allowlist enforced on subscription endpoint
