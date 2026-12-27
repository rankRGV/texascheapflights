import type { APIRoute } from 'astro';
import { weeklyApprovalUrl } from '../../lib/email-approval';

/** Weekly cron. Sends nothing to subscribers: it only posts an approval link to Discord. */
export const GET: APIRoute = async ({ request }) => {
  const cronSecret = import.meta.env.CRON_SECRET || process.env.CRON_SECRET;
  if (!cronSecret || request.headers.get('Authorization') !== `Bearer ${cronSecret}`) {
    return new Response('Unauthorized', { status: 401 });
  }
  const webhook = import.meta.env.DISCORD_WEBHOOK_URL || process.env.DISCORD_WEBHOOK_URL;
  if (!webhook) return Response.json({ error: 'Missing Discord webhook' }, { status: 500 });
  const response = await fetch(webhook, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      content: `📬 **WEEKLY EMAIL READY FOR REVIEW**\nNothing goes out until you approve it. The link lasts 48 hours.\n[Preview and send](${weeklyApprovalUrl(Date.now())})`,
    }),
  });
  if (!response.ok) return Response.json({ error: 'Discord rejected the message' }, { status: 502 });
  return Response.json({ success: true });
};
