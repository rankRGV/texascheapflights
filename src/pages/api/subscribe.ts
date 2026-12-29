import type { APIRoute } from 'astro';
import { Resend } from 'resend';
import { supabase } from '../../lib/supabase';
import { coveredNames, shortName } from '../../lib/regions';
import { accountEmail } from '../../lib/account-email';

export const POST: APIRoute = async ({ request }) => {
  try {
    const apiKey = import.meta.env.RESEND_API_KEY || process.env.RESEND_API_KEY;
    const audienceId = import.meta.env.RESEND_AUDIENCE_ID || process.env.RESEND_AUDIENCE_ID || '';

    if (!apiKey) {
      console.error('RESEND_API_KEY is not set in environment variables');
      return new Response(JSON.stringify({ error: 'Server misconfiguration: Missing API Key.' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const resend = new Resend(apiKey);
    const body = await request.json();
    const { email, airport } = body as { email: string; airport: string };

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      return new Response(JSON.stringify({ error: 'Valid email address is required.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Allowlist validation - only accept known Texas airport codes
    const VALID_AIRPORTS = ['MFE', 'HRL', 'BRO', 'LRD', 'CRP', 'SAT', 'AUS', 'IAH', 'HOU', 'DFW', 'DAL', 'ELP', 'LBB', 'AMA', 'MAF', 'GRK', 'TYR', 'GGG', 'ABI'];
    if (!airport || !VALID_AIRPORTS.includes(airport.toUpperCase())) {
      return new Response(JSON.stringify({ error: 'Invalid airport code. Please select a Texas airport.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    console.log(`Attempting signup for: ${email} from ${airport}`);

    // 1. Sync to Supabase Subscribers Table FIRST to get/generate the magical_token
    let magicalToken = '';
    let alertScope = 'regional';
    let subscriberRecorded = false;
    try {
      const { data: syncData, error: dbError } = await supabase.from('subscribers').upsert({
        email: email.toLowerCase(),
        home_airport: airport.toUpperCase(),
        active: true,
        source: 'waitlist'
      }, { onConflict: 'email' }).select('magical_token, alert_scope').single();

      if (dbError) throw dbError;
      magicalToken = syncData?.magical_token || '';
      alertScope = syncData?.alert_scope || alertScope;
      subscriberRecorded = Boolean(syncData);
      console.log(`Contact synced to Supabase database. Token: ${magicalToken ? 'YES' : 'NO'}`);
    } catch (dbErr: any) {
      console.error('Supabase subscriber sync failed:', dbErr.message || dbErr);
    }
    // The emails go to people in this table, so without a row they are not signed up.
    if (!subscriberRecorded) {
      return new Response(JSON.stringify({ error: 'Signup was not saved.' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 2. Add/Update contact in Resend Audience with the token
    if (audienceId) {
      const contact = {
        email,
        audienceId,
        unsubscribed: false,
        properties: {
          // Without a token from the database, keep whatever Resend already has.
          ...(magicalToken ? { magical_token: magicalToken } : {}),
          home_airport: airport.toUpperCase(),
          alert_scope: alertScope,
        },
      } as any;
      try {
        // The Resend SDK returns errors instead of throwing them. Update first so a
        // returning subscriber is switched back on, then create if they are new.
        const updated = await resend.contacts.update(contact);
        const synced = updated.error ? await resend.contacts.create(contact) : updated;
        if (synced.error) console.warn('Failed to sync contact to Resend:', synced.error.message);
      } catch (contactErr: any) {
        console.warn('Failed to sync contact to Resend:', contactErr.message);
      }
    }

    // 3. Send welcome email. They are already on the list, so a failure here is not a failed signup.
    let welcomeSent = false;
    try {
      const { data, error } = await resend.emails.send({
        from: 'Texas Cheap Flights <waitlist@texascheapflights.com>',
        to: email,
        subject: "You're on the list for cheap Texas flights",
        html: buildWelcomeEmail({ airport, token: magicalToken }),
      });

      if (error) {
        console.error('Resend email error:', error);
        throw new Error(error.message);
      }

      welcomeSent = true;
      console.log('Welcome email sent successfully:', data?.id);
    } catch (emailErr: any) {
      console.error('Email sending failed:', emailErr);
    }

    return new Response(JSON.stringify({ success: true, subscriberRecorded, welcomeSent }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    console.error('CATCH: Subscribe error:', err);
    return new Response(JSON.stringify({
      error: 'Subscription failed.',
      details: err.message
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

function buildWelcomeEmail({ airport, token }: { airport: string; token?: string }): string {
  const name = shortName(airport.toUpperCase());
  const manageLink = `https://texascheapflights.com/manage-subscription?token=${token ?? ''}`;
  return accountEmail(`
    <h1 style="margin:0 0 18px;font-size:30px;line-height:1.15;color:#1b2a3d;">You're in.</h1>
    <p>We'll email you the good fares from ${coveredNames(airport)}. That's once a week, plus an alert when something rare comes up.</p>
    <p>If there's nothing good near you one week, we skip it. When you see a fare you like, check it that day. Prices can change within hours.</p>
    <p style="margin:26px 0;"><a href="https://texascheapflights.com/deals/from/${airport.toLowerCase()}" style="display:inline-block;background:#d4a843;color:#1b2a3d;padding:16px 24px;border-radius:12px;text-decoration:none;font-weight:bold;">See fares from ${name}</a></p>
    <p>I was born and raised in the Rio Grande Valley, and people kept asking me about flights. So I started sharing the ones I find.</p>
    <p>Eddie<br>Texas Cheap Flights</p>`,
    `You signed up at texascheapflights.com. <a href="${manageLink}" style="color:#4a5a6c;">Change your airport or unsubscribe</a>.`);
}
