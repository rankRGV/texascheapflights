import { supabase } from './supabase';
import { normalizeAirlineName } from './airlines';
import { parseTravelDateRange } from './deal-quality';
import { PORTS } from './home-fares';

export interface FareRow { id: string; origin: string; destination: string; price: number; airline: string | null; sent_at: string; raw_title: string | null; travel_dates?: string | null }

export interface GuideFare {
  to: string;
  low: number;
  /** Middle price of everything we found on the route. Null when there are too few to say. */
  middle: number | null;
  airline: string;
  found: string;
  id: string;
}

export const cityOf = (destination: string) => (destination === 'Washington, D.C.' ? destination : (destination || '').split(',')[0].trim());
/** "Houston (Bush)" and so on. Airports we don't list keep their code. */
export const airportName = (code: string) => PORTS[code]?.[0] ?? code;
export const foundOn = (value: string) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/Chicago' });

/** "Jan 21 to Jan 28, 2027", or an empty string when the dates are missing or open. */
export function tripDates(value?: string | null): string {
  const { startDate, endDate } = parseTravelDateRange(value ?? '');
  if (!startDate || !endDate) return '';
  const day = (d: string | Date, year: boolean) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(year ? { year: 'numeric' } : {}), timeZone: 'UTC' });
  const sameYear = new Date(startDate).getUTCFullYear() === new Date(endDate).getUTCFullYear();
  return `${day(startDate, !sameYear)} to ${day(endDate, true)}`;
}

/** One line per destination, cheapest first. Uses the same rules as the homepage map. */
export function summarizeFares(rows: FareRow[], limit = 8): GuideFare[] {
  const routes = new Map<string, FareRow[]>();
  for (const row of rows) {
    const to = cityOf(row.destination);
    if (!(row.price > 0) || row.price > 350 || !to || /National Park|Disney/.test(to) || /^[A-Z]{3}$/.test(to) || row.raw_title?.includes('[TEST]')) continue;
    routes.set(to, [...(routes.get(to) ?? []), row]);
  }
  return [...routes].map(([to, list]) => {
    const sorted = [...list].sort((a, b) => a.price - b.price || b.sent_at.localeCompare(a.sent_at));
    const best = sorted[0];
    return {
      to, low: best.price, middle: sorted.length >= 3 ? sorted[Math.floor(sorted.length / 2)].price : null,
      airline: normalizeAirlineName(best.airline ?? ''), id: best.id, found: foundOn(best.sent_at),
    };
  }).sort((a, b) => a.low - b.low).slice(0, limit);
}

/** Every public fare from one airport, newest first. Null means the database didn't answer. */
export async function loadAirportFares(code: string): Promise<FareRow[] | null> {
  const { data, error } = await supabase
    .from('deals')
    .select('id, origin, destination, price, airline, sent_at, raw_title, travel_dates')
    .eq('origin', code)
    .not('sent_at', 'is', null)
    .order('sent_at', { ascending: false })
    .limit(500);
  if (error || !data) {
    console.error(`Fares failed to load for ${code}:`, error?.message);
    return null;
  }
  return (data as FareRow[]).filter((x) => x.price > 0 && !x.raw_title?.includes('[TEST]') && !/^[A-Z]{3}$/.test(cityOf(x.destination)));
}

/** Null means the database didn't answer. An empty list means we have nothing for that airport. */
export async function loadGuideFares(code: string): Promise<GuideFare[] | null> {
  const rows = await loadAirportFares(code);
  return rows && summarizeFares(rows);
}
