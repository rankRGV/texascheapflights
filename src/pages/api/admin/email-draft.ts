import type { APIRoute } from 'astro';
import { approvalToken } from '../../../lib/email-approval';
import { createApprovedDraft } from '../../../lib/engine';
import { supabase } from '../../../lib/supabase';

const headers = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'none'; form-action 'self' https://resend.com; frame-ancestors 'none'" };
// Browsers also apply form-action to the redirect after the form is submitted.
const reply = (text: string, status: number) => new Response(text, { status, headers });
const escape = (s: string) => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');

const handle: APIRoute = async ({ request }) => {
  const q = new URL(request.url).searchParams;
  const id = q.get('id') || '';
  const expires = Number(q.get('expires'));
  const token = q.get('token');
  if (!/^[a-f0-9-]{36}$/i.test(id) || !Number.isSafeInteger(expires) || expires <= Date.now() ||
      !token || token !== approvalToken(id, expires)) return reply('Invalid or expired approval link.', 403);

  const { data: deal, error } = await supabase.from('deals')
    .select('origin,destination,airline,price,travel_dates,booking_link').eq('id', id).single();
  if (error || !deal || !deal.price || !/^https?:\/\//i.test(deal.booking_link)) return reply('Deal unavailable.', 404);
  const originAirport = escape(deal.origin);
  const destination = escape(deal.destination);
  const price = Number(deal.price);
  if (request.method === 'GET') {
    return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Email approval</title>
      <h1>${originAirport} → ${destination} · $${price}</h1><p>${escape(deal.travel_dates || '')}</p>
      <p>This creates one unsent email in Resend. No email or social post will be sent.</p>
      <form method="post"><button name="approve" value="draft">Create email draft</button></form>`,
      {headers: {...headers, 'Content-Type':'text/html; charset=utf-8'}});
  }
  if ((await request.formData().catch(() => null))?.get('approve') !== 'draft') return reply('Confirmation required.', 400);
  const claims = supabase.storage.from('email-draft-claims');
  const key = id + '.txt';
  const lock = await claims.upload(key, 'pending', { upsert:false, contentType:'text/plain' });
  if (lock.error) {
    const existing = await claims.download(key);
    const saved = await existing.data?.text();
    if (saved && /^[a-f0-9-]{36}$/i.test(saved)) return Response.redirect('https://resend.com/broadcasts/' + saved, 303);
    return reply('Draft pending or unavailable. Check Resend before retrying.', 409);
  }
  try {
    const draft = await createApprovedDraft({originAirport, destination, price, airline: escape(deal.airline || ''),
      explanation:'Check current availability, baggage fees and final pricing before booking.'},
      escape(deal.booking_link), escape(deal.travel_dates || ''));
    await claims.update(key, draft, {contentType:'text/plain'});
    return Response.redirect('https://resend.com/broadcasts/' + draft, 303);
  } catch {
    // Keep the claim on uncertain outcomes so retries cannot duplicate a draft.
    return reply('Could not confirm creation. Check Resend before clearing the approval claim.', 502);
  }
};
export const GET = handle;
export const POST = handle;
