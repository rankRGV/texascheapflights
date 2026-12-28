import type { Resend } from 'resend';
import { supabase } from './supabase';
import type { buildWeeklyEmail, WeeklySubscriber } from './weekly-email';

export const pageHeaders = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'" };
export const reply = (text: string, status: number) => new Response(text, { status, headers: pageHeaders });
export const escapeHtml = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
export const emailClaims = () => supabase.storage.from('email-draft-claims');
export const mailingAddress = (): string => import.meta.env.MAILING_ADDRESS || process.env.MAILING_ADDRESS || '';
export const NO_ADDRESS = '<p><b>Sending is off:</b> add MAILING_ADDRESS in Vercel first. US law requires a postal address in marketing email.</p>';
const BATCH = 100;

/** Active subscribers, minus anyone who unsubscribed on Resend's side. */
export async function mailableSubscribers(resend: Resend): Promise<WeeklySubscriber[]> {
  const audienceId = import.meta.env.RESEND_AUDIENCE_ID || process.env.RESEND_AUDIENCE_ID;
  if (!audienceId) throw new Error('Missing Resend audience');
  const unsubscribed = new Set<string>();
  let after: string | undefined;
  do {
    const { data, error } = await resend.contacts.list({ audienceId, limit: 100, ...(after ? { after } : {}) } as any);
    if (error || !data) throw new Error('Could not read the Resend list');
    for (const contact of data.data) if (contact.unsubscribed) unsubscribed.add(contact.email.toLowerCase());
    after = (data as any).has_more ? data.data.at(-1)?.id : undefined;
  } while (after);
  const { data, error } = await supabase.from('subscribers')
    .select('email,home_airport,alert_scope,max_price,magical_token').eq('active', true).order('email');
  if (error) throw new Error('Could not load subscribers');
  return (data as WeeklySubscriber[]).filter((s) => s.magical_token && !unsubscribed.has(s.email.toLowerCase()));
}

/** The first line of a claim file: what happened to that send. Null when it never started. */
export async function sendStatus(key: string) {
  const { data } = await emailClaims().download(key);
  return data ? (await data.text()).split('\n')[0] : null;
}

/** Sends one mailing at most once. `record` is kept under the status line of the claim file. */
export async function sendOnce(resend: Resend, key: string, emails: ReturnType<typeof buildWeeklyEmail>[], record = '') {
  const claims = emailClaims();
  const file = (status: string) => status + (record && '\n' + record);
  // The create-only upload lets one click through, so a double click cannot send twice.
  const claim = await claims.upload(key, file('started, check Resend'), { upsert: false, contentType: 'text/plain' });
  if (claim.error) return reply('This email was already sent or started.', 409);

  let sent = 0;
  for (let start = 0; start < emails.length; start += BATCH) {
    const batch = emails.slice(start, start + BATCH);
    let error: { message: string; statusCode?: number | null } | null;
    try { ({ error } = await resend.batch.send(batch, { idempotencyKey: `${key}/${start}` })); }
    catch (e) { error = { message: e instanceof Error ? e.message : String(e) }; }
    if (error) {
      // Resend refused the whole batch and nothing went out before it, so a retry is safe.
      const refused = sent === 0 && typeof error.statusCode === 'number' && error.statusCode >= 400 && error.statusCode < 500;
      if (refused) await claims.remove([key]);
      else await claims.update(key, file(`${sent} of ${emails.length} confirmed, then an error. Check Resend.`), { contentType: 'text/plain' });
      return reply(`${sent} of ${emails.length} emails confirmed. ${error.message}. ${refused ? 'Nothing was sent, so you can try again.' : 'Check Resend before doing anything else.'}`, 502);
    }
    sent += batch.length;
  }
  await claims.update(key, file(`sent to ${sent}`), { contentType: 'text/plain' });
  return reply(`Sent to ${sent} subscriber${sent === 1 ? '' : 's'}.`, 200);
}
