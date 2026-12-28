import type { APIRoute } from 'astro';
import { Resend } from 'resend';
import { approvalToken } from '../../../lib/email-approval';
import { emailClaims, escapeHtml, mailableSubscribers, mailingAddress, NO_ADDRESS, pageHeaders, reply, sendOnce, sendStatus } from '../../../lib/email-send';
import { supabase } from '../../../lib/supabase';
import { buildWeeklyEmail, pickWeeklyDeals, type WeeklyDeal, type WeeklyIssue } from '../../../lib/weekly-email';

const WEEK = 7 * 86400000;

async function buildIssue(asOf: number, resend: Resend) {
  const [deals, list, previous] = await Promise.all([
    supabase.from('deals').select('id,origin,destination,price,airline,score,raw_title,travel_dates,booking_link,sent_at')
      .gte('score', 7).gt('sent_at', new Date(asOf - WEEK).toISOString()).lte('sent_at', new Date(asOf).toISOString()),
    mailableSubscribers(resend),
    emailClaims().list('weekly', { limit: 1 }),
  ]);
  if (deals.error || previous.error) throw new Error('Could not load the weekly email data');
  const issue: WeeklyIssue = {
    asOf, relaunch: previous.data.length === 0,
    mailingAddress: mailingAddress(),
  };
  const messages = list
    .map((subscriber) => ({ subscriber, pick: pickWeeklyDeals(deals.data as WeeklyDeal[], subscriber, issue) }))
    .filter(({ pick }) => pick.deals.length > 0);
  return { issue, messages, skipped: list.length - messages.length };
}

const handle: APIRoute = async ({ request }) => {
  const q = new URL(request.url).searchParams;
  const asOf = Number(q.get('asOf'));
  const expires = Number(q.get('expires'));
  const token = q.get('token');
  if (!Number.isSafeInteger(asOf) || asOf <= 0 || !Number.isSafeInteger(expires) || expires <= Date.now() ||
      !token || token !== approvalToken('weekly:' + asOf, expires)) return reply('Invalid or expired approval link.', 403);
  const apiKey = import.meta.env.RESEND_API_KEY || process.env.RESEND_API_KEY;
  if (!apiKey) return reply('Missing Resend key.', 500);
  const resend = new Resend(apiKey);

  const key = 'weekly/' + new Date(asOf).toISOString().slice(0, 10) + '.txt';
  const status = await sendStatus(key);
  if (status) return reply('This weekly email was already sent or started: ' + status, 409);

  let built: Awaited<ReturnType<typeof buildIssue>>;
  try { built = await buildIssue(asOf, resend); }
  catch (error) { return reply(error instanceof Error ? error.message : 'Unavailable', 502); }
  const { issue, messages, skipped } = built;

  if (request.method === 'GET') {
    // One preview per version of the email, without showing anyone's address.
    const versions = new Map<string, { airports: Set<string>; count: number; html: string; subject: string }>();
    for (const { subscriber, pick } of messages) {
      const id = pick.elsewhere + pick.deals.map((deal) => deal.id).join();
      const version = versions.get(id);
      if (version) { version.count++; version.airports.add(subscriber.home_airport); continue; }
      const { html, subject } = buildWeeklyEmail({ ...subscriber, magical_token: 'preview' }, pick, issue);
      versions.set(id, { airports: new Set([subscriber.home_airport]), count: 1, html, subject });
    }
    const action = !messages.length ? '<p><b>No deals to send this week.</b></p>'
      : !issue.mailingAddress ? NO_ADDRESS
      : `<form method="post"><button name="approve" value="send" style="font-size:18px;padding:12px 20px;">Send to ${messages.length} subscribers now</button></form>`;
    return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Weekly email</title>
      <body style="font-family:sans-serif;max-width:680px;margin:0 auto;padding:16px;"><h1>Weekly email${issue.relaunch ? ' (comeback issue)' : ''}</h1>
      <p>${messages.length} subscribers get this. ${skipped} are skipped because nothing matched their airports or price limit.</p>${action}
      ${[...versions.values()].sort((a, b) => b.count - a.count).map((v) => `<h2 style="font-size:16px;">${v.count} subscriber${v.count === 1 ? '' : 's'}: ${escapeHtml([...v.airports].join(', '))}</h2>
        <p>Subject: ${escapeHtml(v.subject)}</p><iframe sandbox title="Email preview" srcdoc="${escapeHtml(v.html)}" style="width:100%;height:720px;border:1px solid #ccc;"></iframe>`).join('')}</body>`,
      { headers: { ...pageHeaders, 'Content-Type': 'text/html; charset=utf-8' } });
  }

  if ((await request.formData().catch(() => null))?.get('approve') !== 'send') return reply('Confirmation required.', 400);
  if (!messages.length) return reply('No deals to send this week.', 400);
  if (!issue.mailingAddress) return reply('MAILING_ADDRESS is not set, so nothing was sent.', 400);

  return sendOnce(resend, key, messages.map(({ subscriber, pick }) => buildWeeklyEmail(subscriber, pick, issue)));
};
export const GET = handle;
export const POST = handle;
