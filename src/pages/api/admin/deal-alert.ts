import type { APIRoute } from 'astro';
import { createHash } from 'node:crypto';
import { Resend } from 'resend';
import { approvalToken } from '../../../lib/email-approval';
import { emailClaims, escapeHtml, mailableSubscribers, mailingAddress, NO_ADDRESS, pageHeaders, reply, sendOnce, sendStatus } from '../../../lib/email-send';
import { rareReason } from '../../../lib/rare-deal';
import { supabase } from '../../../lib/supabase';
import { buildWeeklyEmail, pickWeeklyDeals, type WeeklyDeal, type WeeklyIssue } from '../../../lib/weekly-email';

const WEEK = 7 * 86400000;
const FOLDER = 'alerts';
// Claim files remember who was alerted without storing addresses.
const personId = (email: string) => createHash('sha256').update(email.toLowerCase()).digest('hex');

/** Everyone who got a rare deal alert in the last 7 days. */
async function recentlyAlerted(now: number) {
  const { data, error } = await emailClaims().list(FOLDER, { limit: 100, sortBy: { column: 'created_at', order: 'desc' } });
  if (error) throw new Error('Could not read past alerts');
  const people = new Set<string>();
  for (const file of data.filter((f) => Date.parse(f.created_at!) > now - WEEK)) {
    const past = await emailClaims().download(`${FOLDER}/${file.name}`);
    // Without this file we cannot keep the one-a-week promise, so stop.
    if (past.error || !past.data) throw new Error('Could not read a past alert');
    for (const id of (await past.data.text()).split('\n').slice(1)) people.add(id);
  }
  return people;
}

const handle: APIRoute = async ({ request }) => {
  const q = new URL(request.url).searchParams;
  const id = q.get('id');
  const expires = Number(q.get('expires'));
  const token = q.get('token');
  if (!id || !Number.isSafeInteger(expires) || expires <= Date.now() ||
      !token || token !== approvalToken('alert:' + id, expires)) return reply('Invalid or expired approval link.', 403);
  const apiKey = import.meta.env.RESEND_API_KEY || process.env.RESEND_API_KEY;
  if (!apiKey) return reply('Missing Resend key.', 500);
  const resend = new Resend(apiKey);

  const key = `${FOLDER}/${id}.txt`;
  const status = await sendStatus(key);
  if (status) return reply('This alert was already sent or started: ' + status, 409);

  const { data } = await supabase.from('deals')
    .select('id,origin,destination,price,airline,score,raw_title,travel_dates,booking_link,sent_at').eq('id', id).single();
  const deal = data as WeeklyDeal | null;
  const reason = deal && rareReason(deal);
  if (!deal || !reason) return reply('This deal does not qualify for an alert.', 404);

  const now = Date.now();
  const issue: WeeklyIssue = { asOf: now, relaunch: false, alert: true, mailingAddress: mailingAddress() };
  let matched, alerted: Set<string>, firstContact: boolean;
  try {
    const [subscribers, people, weekly] = await Promise.all([mailableSubscribers(resend), recentlyAlerted(now), emailClaims().list('weekly', { limit: 1 })]);
    if (weekly.error) throw new Error('Could not read past weekly emails');
    alerted = people;
    firstContact = weekly.data.length === 0;
    // Same airport, price limit and date rules as the weekly email.
    matched = subscribers.map((subscriber) => ({ subscriber, pick: pickWeeklyDeals([deal], subscriber, issue) }))
      .filter(({ pick }) => pick.deals.length > 0);
  } catch (error) { return reply(error instanceof Error ? error.message : 'Unavailable', 502); }
  const messages = matched.filter(({ subscriber }) => !alerted.has(personId(subscriber.email)));
  const capped = matched.length - messages.length;

  if (request.method === 'GET') {
    const people = `${messages.length} subscriber${messages.length === 1 ? '' : 's'}`;
    const action = !messages.length ? '<p><b>Nobody to alert.</b></p>'
      : !issue.mailingAddress ? NO_ADDRESS
      : `<form method="post"><button name="approve" value="send" style="font-size:18px;padding:12px 20px;">Send alert to ${people} now</button></form>`;
    const mail = messages[0] && buildWeeklyEmail({ ...messages[0].subscriber, magical_token: 'preview' }, messages[0].pick, issue);
    const fare = /^https?:\/\//i.test(deal.booking_link || '') ? `<p><a href="${escapeHtml(deal.booking_link!)}" rel="noreferrer">Check the fare is still live</a> before you send.</p>` : '';
    return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Rare deal alert</title>
      <body style="font-family:sans-serif;max-width:680px;margin:0 auto;padding:16px;"><h1>Rare deal alert</h1>
      <p>${people} near ${escapeHtml(deal.origin)} would get this.${capped ? ` ${capped} more matched but already got an alert in the last 7 days.` : ''}</p>
      ${reason === 'score' ? '<p><b>This source gave no average price.</b> It is here because it scored 9 or higher, so check it yourself.</p>' : ''}
      ${firstContact ? '<p><b>The comeback email has not gone out yet.</b> This would be the first thing these people hear from us.</p>' : ''}
      ${fare}${action}
      ${mail ? `<p>Subject: ${escapeHtml(mail.subject)}</p><iframe sandbox title="Email preview" srcdoc="${escapeHtml(mail.html)}" style="width:100%;height:720px;border:1px solid #ccc;"></iframe>` : ''}</body>`,
      { headers: { ...pageHeaders, 'Content-Type': 'text/html; charset=utf-8' } });
  }

  if ((await request.formData().catch(() => null))?.get('approve') !== 'send') return reply('Confirmation required.', 400);
  if (!messages.length) return reply('Nobody to alert.', 400);
  if (!issue.mailingAddress) return reply('MAILING_ADDRESS is not set, so nothing was sent.', 400);
  return sendOnce(resend, key, messages.map(({ subscriber, pick }) => buildWeeklyEmail(subscriber, pick, issue)),
    messages.map(({ subscriber }) => personId(subscriber.email)).join('\n'));
};
export const GET = handle;
export const POST = handle;
