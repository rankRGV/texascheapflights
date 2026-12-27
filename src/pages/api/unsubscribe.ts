import type { APIRoute } from 'astro';
import { POST as updatePreferences } from './update-preferences';

const page = (body: string, status = 200) => new Response(
  `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Unsubscribe</title>
  <body style="font-family:sans-serif;max-width:480px;margin:48px auto;padding:16px;color:#1b2a3d;"><h1>Texas Cheap Flights</h1>${body}</body>`,
  { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });

// Mail scanners open links, so a GET only asks. Mail apps' one-click button sends a POST.
export const GET: APIRoute = async () =>
  page('<p>Stop getting our weekly flight deals?</p><form method="post"><button style="font-size:16px;padding:12px 20px;">Unsubscribe</button></form>');

export const POST: APIRoute = async (context) => {
  const token = new URL(context.request.url).searchParams.get('token');
  if (!token) return page('<p>This link is missing its code. Use the link in your latest email.</p>', 400);
  const result = await updatePreferences({ ...context, request: new Request(context.request.url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, active: false }),
  }) });
  return result.ok ? page("<p>You're unsubscribed. We won't email you again.</p>")
    : page('<p>That did not work. Please try again in a few minutes.</p>', 500);
};
