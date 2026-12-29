import type { APIRoute } from 'astro';
import { Resend } from 'resend';
import { supabase } from '../../lib/supabase';
import { accountEmail } from '../../lib/account-email';

export const POST: APIRoute = async ({ request }) => {
    try {
        const apiKey = import.meta.env.RESEND_API_KEY || process.env.RESEND_API_KEY;
        if (!apiKey) {
            return new Response(JSON.stringify({ error: 'Server misconfiguration.' }), { status: 500 });
        }

        const { email } = await request.json();
        if (!email) {
            return new Response(JSON.stringify({ error: 'Email is required.' }), { status: 400 });
        }

        // 1. Find user in Supabase
        const { data, error: dbError } = await supabase
            .from('subscribers')
            .select('magical_token, email')
            .eq('email', email.toLowerCase())
            .single();

        if (dbError || !data) {
            // Security: Don't reveal if email exists. Still say "Success" but don't send.
            return new Response(JSON.stringify({ success: true, message: 'If you are a subscriber, a link is on its way.' }), { status: 200 });
        }

        // 2. Send email via Resend
        const resend = new Resend(apiKey);
        const magicLink = `https://texascheapflights.com/manage-subscription?token=${data.magical_token}`;

        await resend.emails.send({
            from: 'Texas Cheap Flights <waitlist@texascheapflights.com>',
            to: data.email,
            subject: 'Your Texas Cheap Flights settings link',
            html: accountEmail(`
              <h1 style="margin:0 0 18px;font-size:26px;line-height:1.2;color:#1b2a3d;">Here's your link.</h1>
              <p>Use it to change your airport, your settings, or stop the emails.</p>
              <p style="margin:26px 0;"><a href="${magicLink}" style="display:inline-block;background:#d4a843;color:#1b2a3d;padding:16px 24px;border-radius:12px;text-decoration:none;font-weight:bold;">Open my settings</a></p>
              <p style="font-size:14px;word-break:break-all;">If the button doesn't work, paste this into your browser: ${magicLink}</p>`,
              "Someone asked for this link at texascheapflights.com. If it wasn't you, you can ignore this email. Don't forward it, because anyone with the link can change your settings.")
        });

        return new Response(JSON.stringify({ success: true, message: 'If you are a subscriber, a link is on its way.' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
        });
    } catch (err: any) {
        console.error('Request Access Error:', err);
        return new Response(JSON.stringify({ error: 'Failed to process request.' }), { status: 500 });
    }
};
