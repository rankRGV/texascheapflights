import {searchWindow, tripPriority} from '../../lib/trip-length';
import { supabase } from '../../lib/supabase';
import { allowance, belowAverage, claimSearches } from '../../lib/scout-budget';
import type { APIRoute } from 'astro';
import { processDeal } from '../../lib/engine';
import { getCarrierTier, normalizeAirlineName } from '../../lib/airlines';
import { validateWithFli } from '../../lib/fli-validator';
import { persistDealObservations } from '../../lib/deal-observations';
import { selectDiverseCandidates } from '../../lib/deal-quality';

type OriginGroup = 'regional' | 'major';

type ScoutCandidate = {
    origin: string;
    destination: string;
    destinationCode?: string;
    price: number;
    airline: string;
    link: string;
    start_date?: string;
    end_date?: string;
    originGroup: OriginGroup;
    lane: 'regional-legacy' | 'regional-value' | 'major-legacy' | 'major-value' | 'premium';
    average: number;
    estimatedDiscountPct: number;
    benchmarkSource: 'serpapi_average_price';
    stops?: number;
    durationMinutes?: number;
};

export const PRIMARY_TX_AIRPORTS = [
    "MFE", "HRL", "LRD", "BRO", "CRP", "ELP", "LBB", "MAF", "AMA",
    "GRK", "TYR", "GGG", "ABI", "DFW", "IAH", "AUS", "SAT", "HOU", "DAL"
];

function rotateOrigins(origins: string[], count: number, slot: number): string[] {
    if (origins.length === 0 || count <= 0) return [];

    const start = slot % origins.length;
    const selected: string[] = [];
    for (let index = 0; index < Math.min(count, origins.length); index++) {
        selected.push(origins[(start + index) % origins.length]);
    }

    return selected;
}

function getLane(originGroup: OriginGroup, airline: string, price: number): ScoutCandidate['lane'] {
    const tier = getCarrierTier(airline);

    if (price >= 1200 || tier === 'premium') return 'premium';
    if (originGroup === 'major' && tier !== 'ulcc') return 'major-legacy';
    if (originGroup === 'regional' && tier !== 'ulcc') return 'regional-legacy';
    return originGroup === 'major' ? 'major-value' : 'regional-value';
}

function extractDestinationCode(destination: any): string | undefined {
    const possibleCodes = [
        destination?.destination_id,
        destination?.id,
        destination?.iata_code,
        destination?.airport_code,
        destination?.arrival_airport_code,
        destination?.airport?.id,
        destination?.airport?.iata_code,
        destination?.airports?.[0]?.id,
        destination?.airports?.[0]?.iata_code,
        destination?.name,
    ];

    const code = possibleCodes
        .map((value) => typeof value === 'string' ? value.toUpperCase().trim() : '')
        .find((value) => /^[A-Z]{3}$/.test(value));

    return code || undefined;
}

function extractDestinations(data: any): any[] {
    if (Array.isArray(data?.destinations)) return data.destinations;
    if (!Array.isArray(data?.deals)) return [];

    return data.deals
        .map((deal: any) => ({
            ...deal,
            name: deal.name || deal.destination_name || deal.destination || deal.arrival_airport?.name,
            flight_price: deal.flight_price ?? deal.price ?? deal.total_price,
            airline: deal.airline || deal.airlines?.join?.(', '),
            share_flights_url: deal.share_flights_url || deal.flight_link || deal.booking_link || deal.link,
            destination_id: deal.destination_id || deal.arrival_airport_code || deal.arrival_airport?.id,
            arrival_airport_code: deal.arrival_airport_code,
            start_date: deal.start_date || deal.outbound_date,
            end_date: deal.end_date || deal.return_date,
            average_price: deal.average_price,
            discount_percentage: deal.discount_percentage,
            stops: deal.stops,
            flight_duration: deal.flight_duration,
        }))
        .filter((deal: any) => typeof deal.name === 'string' && deal.name.length > 0);
}

function buildCandidates(origin: string, originGroup: OriginGroup, destinations: any[]): ScoutCandidate[] {
    return destinations
        .map((destination) => {
            const price = Number(destination.flight_price);
            if (!Number.isFinite(price) || price <= 0) return null;

            const airline = normalizeAirlineName(destination.airline || 'Multiple Airlines');
            const lane = getLane(originGroup, airline, price);
            const average = Number(destination.average_price);
            if (!belowAverage(price, average)) return null;
            const estimatedDiscountPct = Math.round(100 * (average - price) / average);
            return {
                origin,
                destination: destination.name,
                destinationCode: extractDestinationCode(destination),
                price,
                airline,
                link: destination.share_flights_url || destination.link || `https://www.google.com/travel/flights?q=Flights%20from%20${origin}%20to%20${destination.name}`,
                start_date: destination.start_date,
                end_date: destination.end_date,
                originGroup,
                lane,
                average,
                estimatedDiscountPct,
                benchmarkSource: 'serpapi_average_price',
                stops: Number.isFinite(Number(destination.stops)) ? Number(destination.stops) : undefined,
                durationMinutes: Number.isFinite(Number(destination.flight_duration)) ? Number(destination.flight_duration) : undefined,
            } satisfies ScoutCandidate;
        })
        .filter((candidate): candidate is ScoutCandidate => candidate !== null);
}

function selectTopDeals(candidates: ScoutCandidate[]): ScoutCandidate[] {
    const sorted = [...candidates].sort((a, b) => a.price / a.average - b.price / b.average || tripPriority(b.destinationCode,b.start_date,b.end_date) - tripPriority(a.destinationCode,a.start_date,a.end_date) || a.price - b.price);
    return selectDiverseCandidates(sorted, 5);
}

export const GET: APIRoute = async ({ request }) => {
    try {
        const serpApiKey = import.meta.env.SERP_API_KEY || process.env.SERP_API_KEY;

        if (!serpApiKey) {
            return new Response(JSON.stringify({ error: "⚠️ SERP_API_KEY is not set. Go to https://serpapi.com/ to get a free API Key." }), { status: 500, headers: { 'Content-Type': 'application/json' } });
        }

        const urlParams = new URL(request.url).searchParams;
        const isTest = urlParams.get('test') === 'true';
        const isDryRun = urlParams.get('dryRun') === 'true';
        const isShadow = urlParams.get('shadow') === 'true';
        const shouldValidateWithFli = urlParams.get('validate') === 'fli';
        const originOverride = urlParams.get('origin')?.toUpperCase();
        const requestedTripLength = urlParams.get('trip_length') || '';
        const shadowProfiles = ['2,4', '5,9', '10,16'];
        const shadowTripLength = shadowProfiles.includes(requestedTripLength)
            ? requestedTripLength
            : shadowProfiles[Math.floor(Date.now() / (24 * 60 * 60 * 1000)) % shadowProfiles.length];
        const sourceEngine = 'google_flights_deals';
        const readOnly = isDryRun || isShadow;

        // Check for a secret to prevent random people from triggering this
        const cronSecret = import.meta.env.CRON_SECRET || process.env.CRON_SECRET;
        const authHeader = request.headers.get('Authorization');

        if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
            return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { 'Content-Type': 'application/json' } });
        }

        const originPools = {
            regional: [
                "MFE", "HRL", "LRD", "BRO", "CRP", "ELP", "LBB", "MAF", "AMA",
                "GRK", "TYR", "GGG", "ABI"
            ],
            major: ["DFW", "IAH", "AUS", "SAT", "HOU", "DAL"]
        };
        const scanSlot = Math.floor(Date.now() / (24 * 60 * 60 * 1000));
        if (isShadow && !originOverride) {
            return new Response(JSON.stringify({
                error: 'Shadow mode requires one origin per request.',
                example: '/api/scout?shadow=true&origin=DFW&trip_length=2,4',
            }), { status: 400, headers: { 'Content-Type': 'application/json' } });
        }
        const scoutList = originOverride && PRIMARY_TX_AIRPORTS.includes(originOverride)
            ? [originOverride]
            : [
                ...rotateOrigins(originPools.regional, 2, scanSlot * 2),
                ...rotateOrigins(originPools.major, 2, scanSlot * 2)
            ];

        const account = await fetch('https://serpapi.com/account.json?' + new URLSearchParams({api_key: serpApiKey}), {cache: 'no-store'});
        if (!account.ok) throw new Error('Scout account check failed');
        const now = new Date();
        const balance = await account.json();
        const cap = allowance(balance, now);
        if (urlParams.get('budget') === 'true') {
            return Response.json({
                sourceEngine, dailyLimit: cap, remaining: balance.total_searches_left,
                renewal: balance.plan_renewal_date, plannedOrigins: scoutList.slice(0, cap)
            }, {headers: {'Cache-Control': 'no-store'}});
        }
        const slots = await claimSearches(supabase.storage, now.toISOString().slice(0, 10), scoutList.length, cap);
        if (!slots) return Response.json({skipped: true, reason: 'Scout free-plan budget or daily limit'});
        if (slots < scoutList.length && scanSlot % 2) scoutList.reverse();
        scoutList.length = slots;
        const tripLength = isShadow ? shadowTripLength : 'rotating';
        const windows: Record<string,string> = {};
        let allDealsFound: ScoutCandidate[] = [];
        const failedOrigins: string[] = [];

        console.log(`   📍 Selected batch for this sweep: ${scoutList.join(', ')}`);

        for (const origin of scoutList) {
            const params = new URLSearchParams({
                engine: sourceEngine,
                departure_id: origin,
                currency: 'USD',
                hl: 'en',
                api_key: serpApiKey
            });
            const pool = originPools.major.includes(origin) ? originPools.major : originPools.regional;
            windows[origin] = isShadow ? shadowTripLength : searchWindow(scanSlot,pool.length,pool.indexOf(origin));
            params.set('trip_length', windows[origin]);

            const url = `https://serpapi.com/search.json?${params.toString()}`;

            // One airport failing must not discard searches already paid for today.
            let data: any;
            try {
                const res = await fetch(url);
                data = await res.json();
                // SerpApi reports an empty search as HTTP 200 with an error message.
                if (res.ok && /hasn't returned any results/i.test(data.error || '')) continue;
                if (!res.ok || data.error || !Array.isArray(data.deals)) throw new Error('Lookup failed');
            } catch {
                console.error(`   ❌ Scout lookup failed for ${origin}`);
                failedOrigins.push(origin);
                continue;
            }

            const destinations = extractDestinations(data);
            if (destinations.length > 0) {
                const originGroup: OriginGroup = originPools.major.includes(origin) ? 'major' : 'regional';
                const found = buildCandidates(origin, originGroup, destinations);
                allDealsFound.push(...(isShadow ? found : found.filter(d =>
                    tripPriority(d.destinationCode,d.start_date,d.end_date) >= 0)));
            }
        }

        if (failedOrigins.length === scoutList.length) throw new Error('Every Scout lookup failed');

        if (allDealsFound.length === 0) {
            console.log(`   ❌ Scout found no candidates that cleared the value thresholds today.`);
            if (readOnly) {
                return new Response(JSON.stringify({
                    success: true,
                    dryRun: isDryRun,
                    shadow: isShadow,
                    sourceEngine,
                    tripLength, windows,
                    selectedOrigins: scoutList,
                    dealsFound: 0, failedOrigins,
                    topDeals: [],
                    sideEffects: {
                        creditSlotsReserved: slots, processDealCalled: false,
                        supabaseWrites: false,
                        discordAlerts: false,
                        resendDrafts: false,
                        socialPosts: false,
                    }
                }), { status: 200, headers: { 'Content-Type': 'application/json' } });
            }
            return new Response(JSON.stringify({ message: "No deals found.", failedOrigins }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }

        const topDeals = selectTopDeals(allDealsFound);
        if (!readOnly && !isTest && !originOverride && process.env.TRIP_RESEARCH_ENABLED === 'true') {
            try {
                const { enqueue } = await import('../../lib/trip-queue.mjs');
                await enqueue(supabase.storage, allDealsFound, now);
            } catch {
                console.warn('Private trip queue unavailable');
            }
        }

        if (readOnly) {
            const validatedDeals = shouldValidateWithFli
                ? await Promise.all(topDeals.map(async (flight) => ({
                    ...flight,
                    validation: await validateWithFli({
                        origin: flight.origin,
                        destination: flight.destinationCode || flight.destination,
                        scoutPrice: flight.price,
                        startDate: flight.start_date,
                        endDate: flight.end_date,
                        cabin: flight.lane === 'premium' ? 'BUSINESS' : 'ECONOMY',
                    }),
                })))
                : topDeals;

            const observationResult = isShadow
                ? await persistDealObservations(topDeals.map((flight) => ({
                    sourceEngine,
                    origin: flight.origin,
                    destination: flight.destination,
                    destinationCode: flight.destinationCode,
                    airline: flight.airline,
                    price: flight.price,
                    startDate: flight.start_date,
                    endDate: flight.end_date,
                    bookingLink: flight.link,
                })))
                : { persisted: false, count: 0, reason: 'dry-run' };

            return new Response(JSON.stringify({
                success: true,
                dryRun: isDryRun,
                shadow: isShadow,
                sourceEngine,
                tripLength, windows,
                validation: shouldValidateWithFli ? 'fli' : 'none',
                selectedOrigins: scoutList,
                dealsFound: allDealsFound.length, failedOrigins,
                topDeals: validatedDeals,
                observations: observationResult,
                sideEffects: {
                    creditSlotsReserved: slots, processDealCalled: false,
                    supabaseWrites: observationResult.persisted,
                    discordAlerts: false,
                    resendDrafts: false,
                    socialPosts: false,
                }
            }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }

        let processedCount = 0;

        for (const flight of topDeals) {
            console.log(`🧠 Sending Scout Deal to Engine: ${flight.origin} -> ${flight.destination}`);

            const title = `✈️ ${isTest ? '[TEST] ' : ''}SCOUT FIND: ${flight.origin} to ${flight.destination} for $${flight.price} (Google average $${Math.round(flight.average)})`;

            const content = `
                The Regional Scout found a Flight Anomaly!
                Route: ${flight.origin} to ${flight.destination}
                Dates: ${flight.start_date || 'Flexible'} to ${flight.end_date || 'Flexible'}
                Price: $${flight.price}
                Airline: ${flight.airline}
                Stops: ${typeof flight.stops === 'number' ? flight.stops : 'Unknown'}
                Flight Duration: ${typeof flight.durationMinutes === 'number' ? `${flight.durationMinutes} minutes` : 'Unknown'}
                
                Google Flights Deals average: $${flight.average}
                Cheaper: $${Math.max(0, flight.average - flight.price)}
                Estimated Discount: ${flight.estimatedDiscountPct}%
                Benchmark Source: ${flight.benchmarkSource}
                Scout Lane: ${flight.lane}
                
                Book Link: ${flight.link}
            `;

            const result = await processDeal(title, content, "Regional Scout");
            if (result && result.success) {
                processedCount++;
            }
        }

        return new Response(JSON.stringify({
            success: true,
            dealsFound: allDealsFound.length,
            dealsProcessedByEngine: processedCount,
            failedOrigins
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });

    } catch {
        console.error("Scout request failed");
        return new Response(JSON.stringify({ error: 'Scout request failed' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    }
}
