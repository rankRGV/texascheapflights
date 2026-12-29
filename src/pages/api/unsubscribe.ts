import type { APIRoute } from 'astro';
import { POST as updatePreferences } from './update-preferences';

const page = (body: string, status = 200) => new Response(
  `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Unsubscribe</title>
  <style>@font-face{font-family:Satoshi;src:url(/fonts/satoshi.woff2) format("woff2");font-weight:300 900}@font-face{font-family:Outfit;src:url(/fonts/outfit.woff2) format("woff2");font-weight:300 700}body{font:19px/1.6 Outfit,sans-serif;background:#f6efe1;color:#1b2a3d;margin:0;padding:28px 20px}main{max-width:560px;margin:7vh auto}img{display:block;width:156px;height:auto}h1{font:900 clamp(38px,7vw,60px)/1 Satoshi,sans-serif;letter-spacing:-.045em}button{font:600 18px Outfit,sans-serif;background:#d4a843;color:#1b2a3d;border:0;border-radius:14px;padding:18px 24px;cursor:pointer}</style>
  <main><img src="/logo-light.svg" alt="Texas Cheap Flights" width="160" height="50">${body}</main>`,
  { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });

// Mail scanners open links, so a GET only asks. Mail apps' one-click button sends a POST.
export const GET: APIRoute = async () =>
  page('<h1>Stop the emails?</h1><p>You won’t get our weekly flight deals or rare fare alerts anymore.</p><form method="post"><button>Unsubscribe</button></form>');

export const POST: APIRoute = async (context) => {
  const token = new URL(context.request.url).searchParams.get('token');
  if (!token) return page('<h1>That link is broken.</h1><p>Use the unsubscribe link in your latest email.</p>', 400);
  const result = await updatePreferences({ ...context, request: new Request(context.request.url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, active: false }),
  }) });
  return result.ok ? page('<h1>You’re unsubscribed.</h1><p>We won’t email you again. If you change your mind, you can <a href="/">sign up again</a>.</p>')
    : page('<h1>That didn’t work.</h1><p>Please try again in a few minutes.</p>', 500);
};
