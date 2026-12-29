import { googleAverage } from './deal-showcase';
import { parseTravelDateRange } from './deal-quality';
import { normalizeAirlineName } from './airlines';
import { coveredNames, getClusterAirports, shortName } from './regions';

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
/** Above this a fare can still be a good one, but it shouldn't lead an email about cheap flights. */
export const LEAD_PRICE = 350;

const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const shortDate = (value: string | number) =>
  new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

function rank(a: WeeklyDeal, b: WeeklyDeal) {
  const pricey = (d: WeeklyDeal) => Number(d.price > LEAD_PRICE);
  const discount = (d: WeeklyDeal) => { const avg = googleAverage(d); return avg ? 1 - d.price / avg : 0; };
  return pricey(a) - pricey(b) || (b.score ?? 0) - (a.score ?? 0) || discount(b) - discount(a) || a.price - b.price;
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

/** "Orlando, USA" reads as "Orlando". */
export const cityOf = (destination: string) => (destination === 'Washington, D.C.' ? destination : (destination || '').split(',')[0].trim());

export function buildWeeklyEmail(subscriber: WeeklySubscriber, pick: WeeklyPick, issue: WeeklyIssue) {
  const home = subscriber.home_airport.toUpperCase();
  const city = shortName(home);
  const manage = SITE + '/manage-subscription?token=' + encodeURIComponent(subscriber.magical_token);
  const unsubscribe = unsubscribeUrl(subscriber.magical_token);

  const fares = pick.deals.map((deal) => {
    const average = googleAverage(deal);
    const { startDate, endDate } = parseTravelDateRange(deal.travel_dates);
    return {
      price: deal.price, average,
      route: `${shortName(deal.origin.toUpperCase())} to ${cityOf(deal.destination)}`,
      airline: normalizeAirlineName(deal.airline ?? '').replace(/^unknown.*/i, '') || 'Airline varies',
      dates: startDate && endDate ? `${shortDate(startDate)} to ${shortDate(endDate)}` : 'dates vary',
      link: /^https?:\/\//i.test(deal.booking_link || '') ? deal.booking_link! : SITE + '/deal/' + deal.id,
      versus: average ? `Google's average is $${average}. This is $${average - deal.price} less.` : '',
      found: shortDate(deal.sent_at),
    };
  });
  const [top, ...rest] = fares;

  const scope = subscriber.alert_scope;
  const near = getClusterAirports(home).length > 1 && scope !== 'local';
  const subject = issue.alert
    ? `Rare fare: ${top.route} for $${top.price}` + (top.average ? ` (Google's average is $${top.average})` : '')
    : issue.relaunch ? `${top.route} for $${top.price} (and sorry we went quiet)`
    : `${top.route} for $${top.price}` + (rest[0] ? `, ${cityOf(pick.deals[1].destination)} for $${rest[0].price}` : '');
  const heading = issue.relaunch ? 'Sorry we went quiet.' : issue.alert ? 'This one is rare.' : scope === 'statewide' ? "This week's good fares from Texas" : `This week's good fares ${near ? 'near' : 'from'} ${city}`;
  const opening = [
    ...(issue.relaunch ? ["You signed up for cheap flights from Texas, and then you didn't hear from us. That's on me. I rebuilt how we find fares, and the emails are starting again."] : []),
    ...(issue.alert ? [(top.average ? `It's ${Math.round(100 * (1 - top.price / top.average))}% below Google's average for this trip` : 'It stood out from everything else we found') + ", so we didn't wait for Thursday's email. It may not last."] : []),
    ...(pick.elsewhere ? [`We didn't find anything good ${near ? 'near' : 'from'} ${city} this week, so ${fares.length === 1 ? "here's one" : 'these are'} from the rest of Texas. After this, we'll skip a week like that.`]
      : scope !== 'statewide' && !issue.alert && !pick.deals.some((deal) => deal.origin.toUpperCase() === home)
      ? [`Nothing from ${city} itself was good enough this week, so ${fares.length === 1 ? 'this one is' : 'these are'} from airports near you.`]
      : issue.relaunch ? [fares.length === 1 ? "Here's what we found this week." : "Here's the best of what we found this week."] : []),
  ];
  const covers = scope === 'statewide' ? 'You get fares from all over Texas.'
    : near ? `You get fares from ${coveredNames(home)}. ${city} comes first.` : `You get fares from ${city}.`;
  const changes = [
    "One email a week. If there's nothing good, we skip it.",
    'A separate alert when something rare pops up.',
    covers + ' You can change that anytime.',
    "When Google has an average price for the trip, you'll see it next to ours.",
    'I look over every email before it goes out.',
  ];
  const note = `Prices are round trip and were live when we found them. ${fares.some((x) => x.average) ? 'Averages come from Google Flights. ' : ''}Fares can change within hours, and bags can cost extra, so check the final price before you book.`;
  const preheader = issue.relaunch ? 'The emails are starting again. Here is what we found this week.' : `${top.airline}, ${top.dates}. ${top.versus || `Found ${top.found}.`}`;

  // Colors and sizes come from DESIGN.md. Email apps need them written on every tag, in plain fonts.
  const p = 'margin:0 0 14px;font-size:17px;line-height:1.55;color:#1b2a3d;';
  const link = 'color:#0369a1;';
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${escape(subject)}</title></head>
<body style="margin:0;padding:0;background:#f6efe1;font-family:Helvetica,Arial,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;">${escape(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6efe1;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#fffdf7;border-radius:18px;">
<tr><td style="padding:26px 26px 0;"><a href="${SITE}"><img src="${SITE}/logo-light.png" width="154" height="48" alt="Texas Cheap Flights" style="display:block;border:0;color:#1b2a3d;font-size:20px;font-weight:bold;"></a></td></tr>
<tr><td style="padding:26px 26px 8px;">
<h1 style="margin:0 0 14px;font-size:32px;line-height:1.1;letter-spacing:-1px;color:#1b2a3d;">${escape(heading)}</h1>
${opening.map((line) => `<p style="${p}">${escape(line)}</p>`).join('\n')}
</td></tr>
<tr><td style="padding:4px 14px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0369a1;border-radius:14px;"><tr><td style="padding:24px 22px 26px;color:#fffdf7;">
<p style="margin:0;font-size:25px;line-height:1.2;font-weight:bold;letter-spacing:-0.5px;">${escape(top.route)}</p>
<p style="margin:4px 0 10px;font-size:68px;line-height:1;font-weight:bold;letter-spacing:-3px;color:#ffd467;">$${top.price}</p>
<p style="margin:0 0 20px;font-size:16px;line-height:1.5;">${escape(top.airline)}, ${escape(top.dates)}. Found ${escape(top.found)}.${top.versus ? `<br>${escape(top.versus)}` : ''}</p>
<a href="${escape(top.link)}" style="display:inline-block;background:#d4a843;color:#1b2a3d;font-size:17px;line-height:1.2;font-weight:bold;text-decoration:none;padding:16px 22px;border-radius:14px;">Check today's price</a>
</td></tr></table></td></tr>
${rest.map((x, i) => `<tr><td style="padding:0 26px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="${i ? 'border-top:1px solid #dcd8cf;' : ''}"><tr>
<td style="padding:16px 14px 16px 0;vertical-align:top;">
<p style="margin:0 0 3px;font-size:18px;line-height:1.3;font-weight:bold;color:#1b2a3d;">${escape(x.route)}</p>
<p style="margin:0;font-size:15px;line-height:1.5;color:#4a5a6c;">${escape(x.airline)}, ${escape(x.dates)}. Found ${escape(x.found)}.${x.versus ? `<br>${escape(x.versus)}` : ''}</p>
</td>
<td align="right" style="padding:14px 0;vertical-align:top;white-space:nowrap;">
<p style="margin:0;font-size:30px;line-height:1.1;font-weight:bold;letter-spacing:-1px;color:#1b2a3d;">$${x.price}</p>
<a href="${escape(x.link)}" style="${link}display:inline-block;padding:8px 0;font-size:15px;">Check price</a>
</td></tr></table></td></tr>`).join('\n')}
<tr><td style="padding:12px 26px 26px;"><p style="margin:0;font-size:14px;line-height:1.55;color:#4a5a6c;">${escape(note)}</p></td></tr>
${issue.relaunch ? `<tr><td style="padding:26px 26px 12px;border-top:1px solid #dcd8cf;">
<h2 style="margin:0 0 12px;font-size:23px;line-height:1.2;letter-spacing:-0.5px;color:#1b2a3d;">How it works now</h2>
<ul style="margin:0 0 18px;padding-left:20px;font-size:17px;line-height:1.5;color:#1b2a3d;">${changes.map((line) => `<li style="margin:0 0 8px;">${escape(line)}</li>`).join('')}</ul>
<p style="${p}">Not for you anymore? No hard feelings. <a href="${unsubscribe}" style="${link}">Unsubscribe here</a>.</p>
<p style="${p}">Eddie<br>Texas Cheap Flights</p></td></tr>` : ''}
</table>
<p style="max-width:560px;margin:18px auto 0;font-size:14px;line-height:1.6;color:#4a5a6c;">You signed up at texascheapflights.com and fly from ${escape(city)}.<br>
<a href="${manage}" style="${link}">Change your airport or settings</a> or <a href="${unsubscribe}" style="${link}">unsubscribe</a>.${issue.mailingAddress ? '<br>' + escape(issue.mailingAddress) : ''}</p>
</td></tr></table></body></html>`;

  const text = [
    heading, '', ...opening.flatMap((line) => [line, '']),
    ...fares.flatMap((x) => [`${x.route}: $${x.price} round trip`, `${x.airline}, ${x.dates}. Found ${x.found}.`, ...(x.versus ? [x.versus] : []), x.link, '']),
    note, '',
    ...(issue.relaunch ? ['How it works now', ...changes.map((line) => '- ' + line), '', 'Not for you anymore? No hard feelings. Unsubscribe: ' + unsubscribe, '', 'Eddie', 'Texas Cheap Flights', ''] : []),
    'Change your airport or settings: ' + manage, 'Unsubscribe: ' + unsubscribe, issue.mailingAddress,
  ].join('\n');

  return {
    from: 'Texas Cheap Flights <waitlist@texascheapflights.com>',
    to: subscriber.email, subject, html, text,
    headers: { 'List-Unsubscribe': `<${unsubscribe}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
  };
}
