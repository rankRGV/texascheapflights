import { supabase } from './supabase';
import { normalizeAirlineName } from './airlines';
import { googleAverage } from './deal-showcase';
import { parseTravelDateRange } from './deal-quality';
import { pickWeeklyDeals, type WeeklyDeal } from './weekly-email';

/** Name, latitude, longitude. The homepage map places each airport from these. */
export const PORTS: Record<string, [string, number, number]> = {
  ABI: ['Abilene', 32.41, -99.68], AMA: ['Amarillo', 35.22, -101.71], AUS: ['Austin', 30.19, -97.67],
  BRO: ['Brownsville', 25.91, -97.43], CRP: ['Corpus Christi', 27.77, -97.5], DFW: ['Dallas / Fort Worth', 32.9, -97.04],
  DAL: ['Dallas (Love Field)', 32.85, -96.85], ELP: ['El Paso', 31.81, -106.38], HRL: ['Harlingen', 26.23, -97.65],
  IAH: ['Houston (Bush)', 29.98, -95.34], HOU: ['Houston (Hobby)', 29.65, -95.28], GRK: ['Killeen', 31.07, -97.83],
  LRD: ['Laredo', 27.54, -99.46], GGG: ['Longview', 32.38, -94.71], LBB: ['Lubbock', 33.66, -101.82],
  MFE: ['McAllen', 26.18, -98.24], MAF: ['Midland / Odessa', 31.94, -102.2], SAT: ['San Antonio', 29.53, -98.47],
  TYR: ['Tyler', 32.35, -95.4],
};

const DAY = 86400000;
const MAX_PRICE = 350; // Long-haul fares can be good deals, but they read wrong under "cheap flights".
const PER_AIRPORT = 20;

/** From, to, price, airline, day found, travel dates ("" when they varied). */
export interface MapFare { o: string; d: string; p: number; a: string; f: string; w: string; id: string }
export interface EmailRow { id: string; o: string; d: string; p: number; a: string; avg: number | null; when: string }
export interface HomeFares {
  ok: boolean;
  /** Best first for each airport. */
  map: MapFare[];
  /** What this week's email would hold for each home airport. Empty means no email. */
  emails: Record<string, EmailRow[]>;
  /** The recent fare furthest below Google's average, or null when none has an average. */
  proof: (MapFare & { avg: number }) | null;
}

const centralDay = (value: string) => new Date(value).toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });
const cityOf = (destination: string) => (destination === 'Washington, D.C.' ? destination : destination.split(',')[0].trim());
const shortDay = (value: string) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

const travelDays = (value?: string | null) => {
  const { startDate, endDate } = parseTravelDateRange(value);
  return startDate && endDate ? `${shortDay(startDate)} to ${shortDay(endDate)}` : '';
};

export function rankFares(fares: MapFare[], now: number): MapFare[] {
  const month = centralDay(new Date(now - 30 * DAY).toISOString());
  const season = centralDay(new Date(now - 90 * DAY).toISOString());
  const fresh = (x: MapFare) => Number(x.f >= month) + Number(x.f >= season);
  return Object.keys(PORTS).flatMap((code) => {
    const all = fares.filter((x) => x.o === code);
    // One fare per destination first: newest group, then cheapest. Everything else follows by date.
    const top: MapFare[] = [];
    for (const x of [...all].sort((a, b) => fresh(b) - fresh(a) || a.p - b.p)) if (!top.some((t) => t.d === x.d)) top.push(x);
    return [...top, ...all.filter((x) => !top.includes(x)).sort((a, b) => b.f.localeCompare(a.f))].slice(0, PER_AIRPORT);
  });
}

export function buildHomeFares(deals: WeeklyDeal[], now: number): HomeFares {
  const seen = new Set<string>();
  const usable: (MapFare & { avg: number | null })[] = [];
  for (const deal of deals) {
    const o = deal.origin?.toUpperCase();
    const d = cityOf(deal.destination || '');
    const key = `${o}|${d}|${deal.price}`;
    if (!PORTS[o] || !d || !(deal.price > 0) || deal.price > MAX_PRICE || seen.has(key)) continue;
    if (/National Park|Disney/.test(d) || deal.raw_title?.includes('[TEST]')) continue;
    seen.add(key);
    usable.push({ o, d, p: deal.price, a: normalizeAirlineName(deal.airline), f: centralDay(deal.sent_at), w: travelDays(deal.travel_dates), id: deal.id, avg: googleAverage(deal) });
  }
  const monthAgo = centralDay(new Date(now - 30 * DAY).toISOString());
  const proof = usable
    .filter((x): x is MapFare & { avg: number } => x.avg !== null && x.f >= monthAgo)
    .sort((a, b) => a.p / a.avg - b.p / b.avg)[0] ?? null;

  const week = deals.filter((deal) => (deal.score ?? 0) >= 7 && Date.parse(deal.sent_at) >= now - 7 * DAY && !deal.raw_title?.includes('[TEST]'));
  const emails = Object.fromEntries(Object.keys(PORTS).map((code) => {
    const subscriber = { email: '', home_airport: code, alert_scope: 'regional', magical_token: '' };
    const pick = pickWeeklyDeals(week, subscriber, { asOf: now, relaunch: false, mailingAddress: '' });
    return [code, pick.deals.map((deal): EmailRow => ({
      id: deal.id, o: deal.origin.toUpperCase(), d: cityOf(deal.destination), p: deal.price, a: normalizeAirlineName(deal.airline),
      avg: googleAverage(deal), when: travelDays(deal.travel_dates) || 'Dates vary',
    }))];
  }));
  return { ok: true, map: rankFares(usable.map(({ avg: _avg, ...x }) => x), now), emails, proof };
}

export async function loadHomeFares(now = Date.now()): Promise<HomeFares> {
  const { data, error } = await supabase
    .from('deals')
    .select('id, origin, destination, price, airline, score, raw_title, travel_dates, sent_at')
    .not('sent_at', 'is', null)
    .order('sent_at', { ascending: false })
    .limit(1000);
  if (error || !data) {
    console.error('Homepage fares failed to load:', error?.message);
    return { ok: false, map: [], emails: {}, proof: null };
  }
  return buildHomeFares(data as WeeklyDeal[], now);
}
