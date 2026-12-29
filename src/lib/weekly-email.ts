import { googleAverage } from './deal-showcase';
import { parseTravelDateRange } from './deal-quality';
import { AIRPORT_NAMES, getClusterAirports } from './regions';

export interface WeeklyDeal {
  id: string; origin: string; destination: string; price: number; airline?: string | null;
  score?: number | null; raw_title?: string | null; travel_dates?: string | null;
  booking_link?: string | null; sent_at: string;
}
export interface WeeklySubscriber {
  email: string; home_airport: string; alert_scope?: string | null;
  max_price?: number | null; magical_token: string;
}
/** `alert` marks a same-day email about one rare deal instead of the weekly list. */
export interface WeeklyIssue { asOf: number; relaunch: boolean; alert?: boolean; mailingAddress: string }
export interface WeeklyPick { deals: WeeklyDeal[]; elsewhere: boolean }

const DAY = 86400000;
const SITE = 'https://texascheapflights.com';
const MAX_DEALS = 5;

const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const shortDate = (value: string | number) =>
  new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

function rank(a: WeeklyDeal, b: WeeklyDeal) {
  const discount = (d: WeeklyDeal) => { const avg = googleAverage(d); return avg ? 1 - d.price / avg : 0; };
  return (b.score ?? 0) - (a.score ?? 0) || discount(b) - discount(a) || a.price - b.price;
}

/** The deals one subscriber should see, or none when nothing matches their settings. */
export function pickWeeklyDeals(deals: WeeklyDeal[], subscriber: WeeklySubscriber, issue: WeeklyIssue): WeeklyPick {
  const usable = deals.filter((deal) => {
    if (!(deal.price > 0) || (subscriber.max_price && deal.price > subscriber.max_price)) return false;
    // Skip trips that leave before a reader has a fair chance to book.
    const { startDate } = parseTravelDateRange(deal.travel_dates);
    return !startDate || Date.parse(startDate) >= issue.asOf + 3 * DAY;
  });
  // One row per destination: the cheapest from the airports this person follows.
  const best = (options: WeeklyDeal[], limit: number, order = rank) => {
    const byDestination = new Map<string, WeeklyDeal>();
    for (const deal of options) {
      const key = deal.destination.toLowerCase();
      const known = byDestination.get(key);
      if (!known || deal.price < known.price || (deal.price === known.price && deal.sent_at > known.sent_at)) byDestination.set(key, deal);
    }
    return [...byDestination.values()].sort(order).slice(0, limit);
  };
  if (subscriber.alert_scope === 'statewide') return { deals: best(usable, MAX_DEALS), elsewhere: false };

  const home = subscriber.home_airport.toUpperCase();
  const airports = subscriber.alert_scope === 'local' ? [home] : getClusterAirports(home);
  const nearby = usable.filter((deal) => airports.includes(deal.origin.toUpperCase()));
  // Only the comeback issue goes to people with no local deal, and it says so.
  if (!nearby.length && issue.relaunch) return { deals: best(usable, 3), elsewhere: true };
  // Their own airport leads, so it also supplies the subject line.
  const away = (deal: WeeklyDeal) => Number(deal.origin.toUpperCase() !== home);
  return { deals: best(nearby, MAX_DEALS, (a, b) => away(a) - away(b) || rank(a, b)), elsewhere: false };
}

export function unsubscribeUrl(token: string) {
  return SITE + '/api/unsubscribe?token=' + encodeURIComponent(token);
}

export function buildWeeklyEmail(subscriber: WeeklySubscriber, pick: WeeklyPick, issue: WeeklyIssue) {
  const home = subscriber.home_airport.toUpperCase();
  const city = AIRPORT_NAMES[home] || home;
  const [top, second] = pick.deals;
  const topAverage = googleAverage(top);
  const subject = issue.alert
    ? `Rare deal: ${top.origin} to ${top.destination} for $${top.price}` + (topAverage ? ` (Google's average is $${topAverage})` : '')
    : issue.relaunch
    ? `We went quiet. Here's what's new, plus ${top.origin} to ${top.destination} for $${top.price}`
    : `${top.origin} to ${top.destination} for $${top.price}` + (second ? `, ${second.destination} for $${second.price}` : '');
  const heading = issue.alert ? `Rare deal: ${top.origin} to ${top.destination}`
    : pick.elsewhere ? `Nothing near ${city} this week, so here are the best from the rest of Texas` : `This week's deals near ${city}`;
  const manage = SITE + '/manage-subscription?token=' + encodeURIComponent(subscriber.magical_token);
  const unsubscribe = unsubscribeUrl(subscriber.magical_token);
  const why = (topAverage ? `This fare is ${Math.round(100 * (1 - top.price / topAverage))}% below Google's average for the trip` : 'This fare stood out')
    + ", so we didn't wait for Thursday's email. Prices like this can disappear fast.";
  const intro = [
    'You signed up for cheap flights from Texas, and then we went quiet. Sorry about that.',
    "We've rebuilt how we find deals, and we think you'll like it:",
  ];
  const changes = [
    'You get one email a week, plus a quick alert when something rare pops up.',
    getClusterAirports(home).length > 1 ? 'It covers your airport and the ones near it. You can change that anytime.' : `It covers ${city}. You can change that anytime.`,
    "When Google has an average price for a trip, we show it next to the fare we found.",
    'A person reviews every email before it goes out.',
  ];

  const rows = pick.deals.map((deal) => {
    const average = googleAverage(deal);
    const { startDate, endDate } = parseTravelDateRange(deal.travel_dates);
    const dates = startDate && endDate ? `${shortDate(startDate)} to ${shortDate(endDate)}` : 'Dates vary, see link';
    const link = /^https?:\/\//i.test(deal.booking_link || '') ? deal.booking_link! : SITE + '/deal/' + deal.id;
    const versus = average ? `Google's average: $${average}. You save $${average - deal.price}.` : '';
    return { deal, dates, link, versus, found: shortDate(deal.sent_at) };
  });
  const note = 'Prices are roundtrip and were live when we found them. '
    + (rows.some((row) => row.versus) ? 'The averages come from Google Flights. ' : '')
    + 'Fares change fast, so check the final price and bag fees before you book.';
  const p = 'margin:0 0 14px;font-size:16px;line-height:1.6;color:#334155;';

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escape(subject)}</title></head>
<body style="margin:0;background:#f6efe1;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:16px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;">
<tr><td style="background:#050a14;border-bottom:4px solid #d4a843;padding:18px 24px;"><img src="${SITE}/logo.png" width="192" height="60" alt="Texas Cheap Flights" style="display:block;border:0;color:#ffffff;font-size:20px;font-weight:bold;"></td></tr>
<tr><td style="padding:28px 24px 8px;">
${issue.relaunch ? intro.map((line) => `<p style="${p}">${escape(line)}</p>`).join('') +
    `<ul style="margin:0 0 14px;padding-left:20px;font-size:16px;line-height:1.6;color:#334155;">${changes.map((line) => `<li>${escape(line)}</li>`).join('')}</ul>` +
    `<p style="${p}">Not for you anymore? No hard feelings. <a href="${unsubscribe}" style="color:#0369a1;">Unsubscribe here</a>.</p>` +
    `<p style="${p}">Eddie<br>Texas Cheap Flights</p>` : ''}
<h1 style="margin:14px 0 6px;font-size:22px;line-height:1.3;color:#1b2a3d;">${escape(heading)}</h1>
${issue.alert ? `<p style="${p}">${escape(why)}</p>` : ''}
</td></tr>
${rows.map(({ deal, dates, link, versus, found }) => `<tr><td style="padding:16px 24px;border-top:1px solid #e2e8f0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td style="vertical-align:top;">
<p style="margin:0 0 4px;font-size:18px;font-weight:bold;color:#1b2a3d;">${escape(deal.origin)} to ${escape(deal.destination)}</p>
<p style="margin:0;font-size:14px;line-height:1.5;color:#52616f;">${escape(deal.airline || 'Airline varies')} · ${escape(dates)}<br>${versus ? `<strong style="color:#15803d;">${escape(versus).replace(' You save', '<br>You save')}</strong><br>` : ''}Found ${escape(found)}</p>
</td>
<td align="right" style="vertical-align:top;padding-left:12px;white-space:nowrap;">
<p style="margin:0 0 8px;font-size:26px;font-weight:bold;color:#0369a1;">$${deal.price}</p>
<a href="${escape(link)}" style="display:inline-block;background:#d4a843;color:#050a14;font-size:14px;font-weight:bold;text-decoration:none;padding:10px 14px;border-radius:6px;">Check fare</a>
</td></tr></table></td></tr>`).join('\n')}
<tr><td style="padding:18px 24px;border-top:1px solid #e2e8f0;font-size:14px;line-height:1.6;color:#52616f;">${escape(note)}</td></tr>
<tr><td style="padding:20px 24px;background:#f8fafc;font-size:12px;line-height:1.7;color:#52616f;">You signed up at texascheapflights.com with ${escape(city)} as your home airport.<br>
<a href="${manage}" style="color:#0369a1;">Change airport or settings</a> · <a href="${unsubscribe}" style="color:#0369a1;">Unsubscribe</a>${issue.mailingAddress ? '<br>' + escape(issue.mailingAddress) : ''}</td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    ...(issue.relaunch ? [...intro, ...changes.map((line) => '- ' + line), 'Not for you anymore? Unsubscribe: ' + unsubscribe, '', 'Eddie', 'Texas Cheap Flights', ''] : []),
    heading, '', ...(issue.alert ? [why, ''] : []),
    ...rows.flatMap(({ deal, dates, link, versus, found }) => [
      `${deal.origin} to ${deal.destination}: $${deal.price} roundtrip`,
      `${deal.airline || 'Airline varies'}, ${dates}. Found ${found}.`, ...(versus ? [versus] : []), link, '']),
    note, '',
    'Change airport or settings: ' + manage, 'Unsubscribe: ' + unsubscribe, issue.mailingAddress,
  ].join('\n');

  return {
    from: 'Texas Cheap Flights <waitlist@texascheapflights.com>',
    to: subscriber.email, subject, html, text,
    headers: { 'List-Unsubscribe': `<${unsubscribe}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
  };
}
