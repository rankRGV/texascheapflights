# Hotel research draft

Node 24+ with project dependencies installed. Run offline tests with `node --test scripts/hotel-research.test.mjs`.
For a live draft use `node --env-file=.env.vercel scripts/hotel-research.mjs scripts/nashville.json` with SERP_API_KEY, SUPABASE_URL and SUPABASE_SERVICE_KEY. Keep credentials private.

Pass a saved Google Flights Deals candidate in the sample format. Verify the destination airport matches the city. Prices and average are single traveler USD. The draft uses the selected return result for the complete two-adult round trip and Google Hotels total_rate.extracted_lowest for one stay. Never substitute the nightly or before-tax field. Lowest three hotel totals on the returned page only. No checkout verification. Recheck property fees, baggage, location and availability. Missing fields appear per property. Times older than 24 hours are flagged.

Run one job at a time. Each run can consume two flight searches and one hotel search, including repeated runs. Atomic Supabase claims under followup/<renewal> cap participating callers at 40 flight, 20 hotel and 30 extra searches. Failed requests retain claims. Account reads are separate from claims, so simultaneous unrelated account usage can race the balance guard. No cron, subscriber writes or posting. Nonstop round trips only.

## Private automation (disabled by default)

Before an approved deployment, provision a private Supabase Storage bucket named `private-trip-research` with no public or client access. Use the existing server-only service key and CRON_SECRET. Enable only with TRIP_RESEARCH_ENABLED=true. No new third-party subscription is required. Check hosting and storage allowances before activation.

Scout saves a daily queue at 14 UTC for normal runs. Missing airport codes or dates stay in review. Only the best observation per route and date competes. The authenticated 15 UTC worker takes one previously unclaimed itinerary at least 50% below average, prioritizing 70% or more. 30–49.99% stays on watch until rediscovered. Unselected fares expire with the batch. Claims persist across retries, including failures. Inspect private drafts/ for HTML, quote JSON and failure records. Download HTML locally to review. No publishing endpoint. An empty queue returns no batch. Successful drafts include a five-slide .carousel.html motion preview for private review. Disable with the same flag. Review storage usage and remove expired drafts manually.

Nashville and nine other airport codes have suggested stops. Other cities use generic planning prompts. All activities and costs require review. A discovery discount is never carried into the draft as verified savings. The two-person recheck must still be below twice the provider average. Nonstop routes only.

