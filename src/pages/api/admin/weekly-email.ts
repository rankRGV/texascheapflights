import type { APIRoute } from 'astro';
import { Resend } from 'resend';
import { approvalToken } from '../../../lib/email-approval';
import { supabase } from '../../../lib/supabase';
import { buildWeeklyEmail, pickWeeklyDeals, type WeeklyDeal, type WeeklyIssue, type WeeklySubscriber } from '../../../lib/weekly-email';

const headers = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'" };
const reply = (text: string, status: number) => new Response(text, { status, headers });
const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const WEEK = 7 * 86400000;
const BATCH = 100;

async function unsubscribedInResend(resend: Resend, audienceId: string) {
  const unsubscribed = new Set<string>();
  let after: string | undefined;
  do {
    const { data, error } = await resend.contacts.list({ audienceId, limit: 100, ...(after ? { after } : {}) } as any);
    if (error || !data) throw new Error('Could not read the Resend list');
    for (const contact of data.data) if (contact.unsubscribed) unsubscribed.add(contact.email.toLowerCase());
    after = (data as any).has_more ? data.data.at(-1)?.id : undefined;
  } while (after);
  return unsubscribed;
}

async function buildIssue(asOf: number, resend: Resend) {
  const audienceId = import.meta.env.RESEND_AUDIENCE_ID || process.env.RESEND_AUDIENCE_ID;
  if (!audienceId) throw new Error('Missing Resend audience');
  const [deals, subscribers, previous, unsubscribed] = await Promise.all([
    supabase.from('deals').select('id,origin,destination,price,airline,score,raw_title,travel_dates,booking_link,sent_at')
      .gte('score', 7).gt('sent_at', new Date(asOf - WEEK).toISOString()).lte('sent_at', new Date(asOf).toISOString()),
    supabase.from('subscribers').select('email,home_airport,alert_scope,max_price,magical_token').eq('active', true).order('email'),
    supabase.storage.from('email-draft-claims').list('weekly', { limit: 1 }),
    unsubscribedInResend(resend, audienceId),
  ]);
  if (deals.error || subscribers.error || previous.error) throw new Error('Could not load the weekly email data');
  const issue: WeeklyIssue = {
    asOf, relaunch: previous.data.length === 0,
    mailingAddress: import.meta.env.MAILING_ADDRESS || process.env.MAILING_ADDRESS || '',
  };
  const list = (subscribers.data as WeeklySubscriber[]).filter((s) => s.magical_token && !unsubscribed.has(s.email.toLowerCase()));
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

  const claims = supabase.storage.from('email-draft-claims');
  const key = 'weekly/' + new Date(asOf).toISOString().slice(0, 10) + '.txt';
  const { data: alreadySent } = await claims.download(key);
  if (alreadySent) return reply('This weekly email was already sent or started: ' + await alreadySent.text(), 409);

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
      : !issue.mailingAddress ? '<p><b>Sending is off:</b> add MAILING_ADDRESS in Vercel first. US law requires a postal address in marketing email.</p>'
      : `<form method="post"><button name="approve" value="send" style="font-size:18px;padding:12px 20px;">Send to ${messages.length} subscribers now</button></form>`;
    return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Weekly email</title>
      <body style="font-family:sans-serif;max-width:680px;margin:0 auto;padding:16px;"><h1>Weekly email${issue.relaunch ? ' (comeback issue)' : ''}</h1>
      <p>${messages.length} subscribers get this. ${skipped} are skipped because nothing matched their airports or price limit.</p>${action}
      ${[...versions.values()].sort((a, b) => b.count - a.count).map((v) => `<h2 style="font-size:16px;">${v.count} subscriber${v.count === 1 ? '' : 's'}: ${escape([...v.airports].join(', '))}</h2>
        <p>Subject: ${escape(v.subject)}</p><iframe sandbox title="Email preview" srcdoc="${escape(v.html)}" style="width:100%;height:720px;border:1px solid #ccc;"></iframe>`).join('')}</body>`,
      { headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8' } });
  }

  if ((await request.formData().catch(() => null))?.get('approve') !== 'send') return reply('Confirmation required.', 400);
  if (!messages.length) return reply('No deals to send this week.', 400);
  if (!issue.mailingAddress) return reply('MAILING_ADDRESS is not set, so nothing was sent.', 400);

  // The create-only upload lets one click through, so a double click cannot send twice.
  const claim = await claims.upload(key, 'started, check Resend', { upsert: false, contentType: 'text/plain' });
  if (claim.error) return reply('This weekly email was already sent or started.', 409);

  let sent = 0;
  for (let start = 0; start < messages.length; start += BATCH) {
    const emails = messages.slice(start, start + BATCH).map(({ subscriber, pick }) => buildWeeklyEmail(subscriber, pick, issue));
    let error: { message: string; statusCode?: number | null } | null;
    try { ({ error } = await resend.batch.send(emails, { idempotencyKey: `${key}/${start}` })); }
    catch (e) { error = { message: e instanceof Error ? e.message : String(e) }; }
    if (error) {
      // Resend refused the whole batch and nothing went out before it, so a retry is safe.
      const refused = sent === 0 && typeof error.statusCode === 'number' && error.statusCode >= 400 && error.statusCode < 500;
      if (refused) await claims.remove([key]);
      else await claims.update(key, `${sent} of ${messages.length} confirmed, then an error. Check Resend.`, { contentType: 'text/plain' });
      return reply(`${sent} of ${messages.length} emails confirmed. ${error.message}. ${refused ? 'Nothing was sent, so you can try again.' : 'Check Resend before doing anything else.'}`, 502);
    }
    sent += emails.length;
  }
  await claims.update(key, `sent to ${sent}`, { contentType: 'text/plain' });
  return reply(`Sent to ${sent} subscribers.`, 200);
};
export const GET = handle;
export const POST = handle;
