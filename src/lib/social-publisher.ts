import { buildSocialWebhookPayload, type SocialVisualVariant } from './social-payload';
import { formatSocialTravelDates } from './social-travel-dates';
import { adminPassword } from './admin-auth';
import { supabase } from './supabase';
import type { ShowcaseDeal } from './deal-showcase';

type SocialDeal = ShowcaseDeal & {
  booking_link?: string | null;
  posted_to_social?: boolean | null;
};

type MetaResponse = {
  id?: string;
  post_id?: string;
  creation_id?: string;
  error?: { message?: string };
  [key: string]: unknown;
};

const GRAPH_VERSION = import.meta.env.META_GRAPH_VERSION || process.env.META_GRAPH_VERSION || 'v25.0';
const PAGE_ID = import.meta.env.META_PAGE_ID || process.env.META_PAGE_ID || '100525161325639';
const INSTAGRAM_USER_ID = import.meta.env.META_INSTAGRAM_USER_ID || process.env.META_INSTAGRAM_USER_ID || '17841418564319174';
const ACCESS_TOKEN = import.meta.env.META_ACCESS_TOKEN || process.env.META_ACCESS_TOKEN || '';
const SUPABASE_URL = import.meta.env.SUPABASE_URL || process.env.SUPABASE_URL || '';

function env(name: string): string {
  return import.meta.env[name] || process.env[name] || '';
}

/** Meta answered and refused, so nothing was published by that call. */
class MetaRejection extends Error {}

function requireConfig() {
  if (!ACCESS_TOKEN) {
    throw new Error('META_ACCESS_TOKEN is not configured. Add the renewed Meta token to Vercel before posting.');
  }
  if (!SUPABASE_URL) {
    throw new Error('SUPABASE_URL is not configured.');
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function metaPost(path: string, values: Record<string, string | number | boolean>): Promise<MetaResponse> {
  const form = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    form.set(key, String(value));
  }
  form.set('access_token', ACCESS_TOKEN);

  const response = await fetch('https://graph.facebook.com/' + GRAPH_VERSION + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form,
  });
  const body = await response.json() as MetaResponse;

  if (!response.ok || body.error) {
    throw new MetaRejection('Meta API ' + path + ' failed: ' + (body.error?.message || response.statusText));
  }

  return body;
}

async function materializeImage(imageUrl: string, fileName: string): Promise<string> {
  const response = await fetch(imageUrl);
  if (!response.ok) {
    throw new Error('Deal card request failed: ' + response.status);
  }

  const bytes = new Uint8Array(await response.arrayBuffer());
  const { error } = await supabase.storage
    .from('deal-cards')
    .upload(fileName, bytes, {
      contentType: 'image/png',
      upsert: true,
    });

  if (error) throw new Error('Supabase image upload failed: ' + error.message);
  return SUPABASE_URL + '/storage/v1/object/public/deal-cards/' + fileName;
}

function buildSocialCopy(deal: SocialDeal, variant: SocialVisualVariant) {
  const route = deal.origin + ' → ' + deal.destination;
  const price = deal.price ? '$' + deal.price : 'a low fare';
  const airline = deal.airline || 'multiple airlines';
  const travelDates = formatSocialTravelDates(deal.travel_dates);
  const dates = travelDates ? ' Dates: ' + travelDates + '.' : '';
  const instagramDates = travelDates ? '\n' + travelDates : '';
  const localNote = deal.origin === 'MFE' || deal.origin === 'HRL' || deal.origin === 'BRO'
    ? 'The Valley should see this one.'
    : deal.origin === 'SAT'
      ? 'San Antonio travelers, this one is worth checking.'
      : deal.origin === 'DFW' || deal.origin === 'DAL'
        ? 'Dallas travelers, check both airports before booking.'
        : 'Texas travelers, check this before the fare moves.';

  // Rotate the voice independently from the visual card so repeated deals do
  // not receive the same caption simply because they share a visual family.
  const seed = deal.id.split('').reduce((total, character) => total + character.charCodeAt(0), 0);
  const index = seed % 4;
  const facebookTemplates = [
    '✈️ ' + route + ' is showing at ' + price + ' roundtrip on ' + airline + '.' + dates + ' ' + localNote + ' Check the live fare before booking: ' + (deal.booking_link || 'https://texascheapflights.com'),
    'Would you take ' + route + ' for ' + price + '? It is listed on ' + airline + '.' + dates + ' ' + localNote + ' Fares can move, so verify the final price before booking.',
    'A Texas departure worth a quick look: ' + route + ' for ' + price + ' roundtrip.' + dates + ' ' + localNote + ' Deal details: texascheapflights.com.',
    'Today\'s fare check: ' + route + ' at ' + price + ' on ' + airline + '.' + dates + ' ' + localNote + ' Open the deal and compare the live fare before you book.',
  ];
  const instagramTemplates = [
    price + ' roundtrip: ' + route + ' ✈️\n' + airline + instagramDates + '\nCheck the live fare before booking.',
    route + ' for ' + price + ' ✈️\n' + airline + instagramDates + '\nWould you take this trip?',
    'Texas fare check ✈️\n' + route + '\n' + price + ' roundtrip on ' + airline + instagramDates + '\nWorth a quick look before the fare changes.',
    'A route to watch:\n' + route + '\n' + price + ' on ' + airline + instagramDates + '\nVerify the live price before booking.',
  ];

  return {
    facebook: facebookTemplates[index],
    instagram: instagramTemplates[index] + '\n\n#TexasCheapFlights #' + deal.origin + ' #FlightDeals #TravelTexas',
  };
}

async function createInstagramContainer(imageUrl: string, caption: string, mediaType = 'IMAGE', extra: Record<string, string> = {}): Promise<string> {
  const container = await metaPost('/' + INSTAGRAM_USER_ID + '/media', {
    image_url: imageUrl,
    caption,
    media_type: mediaType,
    ...extra,
  });

  if (!container.id) throw new Error('Instagram did not return a media container ID.');
  await sleep(8000);
  return container.id;
}

function publishInstagramContainer(containerId: string) {
  return metaPost('/' + INSTAGRAM_USER_ID + '/media_publish', { creation_id: containerId });
}

/**
 * Marks the deal as posted before anything goes out. The database applies the
 * update to only one caller, so a double click cannot publish the deal twice.
 */
async function claimDeal(dealId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('deals')
    .update({ posted_to_social: true })
    .eq('id', dealId)
    .or('posted_to_social.is.null,posted_to_social.eq.false')
    .select('id');
  if (error) throw new Error('Could not reserve the deal for posting: ' + error.message);
  return Boolean(data?.length);
}

async function releaseDeal(dealId: string) {
  const { error } = await supabase.from('deals').update({ posted_to_social: false }).eq('id', dealId);
  if (error) console.warn('Nothing was posted, but the deal is still marked as posted:', error.message);
}

export async function publishDealToSocial(deal: SocialDeal) {
  requireConfig();

  if (!deal.id) throw new Error('Deal is missing an ID.');
  if (deal.posted_to_social) {
    return { skipped: true, reason: 'already-posted', dealId: deal.id };
  }

  const cardSecret = env('DEAL_CARD_SECRET') || adminPassword();
  if (!cardSecret) throw new Error('DEAL_CARD_SECRET or ADMIN_PASSWORD is not configured.');
  const payload = buildSocialWebhookPayload(deal, cardSecret);
  const variant = payload.social_context.variant;
  const copy = buildSocialCopy(deal, variant);
  const filePrefix = deal.id + '-' + variant;

  if (!await claimDeal(deal.id)) {
    return { skipped: true, reason: 'already-posted', dealId: deal.id };
  }

  // Do every step that can fail quietly first. Until the Facebook call, nothing is
  // public, so a failure releases the deal and the approval can be retried.
  let feedImageUrl: string;
  let storyImageUrl: string | null;
  let instagramContainer: string;
  try {
    feedImageUrl = await materializeImage(payload.social_context.deal_card_url, filePrefix + '-feed.png');
    storyImageUrl = env('META_PUBLISH_STORIES').toLowerCase() === 'true'
      ? await materializeImage(payload.social_context.story_deal_card_url, filePrefix + '-story.png')
      : null;
    instagramContainer = await createInstagramContainer(feedImageUrl, copy.instagram);
  } catch (error) {
    await releaseDeal(deal.id);
    throw error;
  }

  // Once something may be public, the deal stays marked as posted even on an
  // error. Retrying would put a second copy on Facebook.
  const live: string[] = [];
  try {
    const facebook = await metaPost('/' + PAGE_ID + '/photos', {
      url: feedImageUrl,
      caption: copy.facebook,
    });
    live.push('Facebook post');

    const instagram = await publishInstagramContainer(instagramContainer);
    live.push('Instagram post');

    const result: Record<string, unknown> = {
      skipped: false,
      dealId: deal.id,
      variant,
      facebookPostId: facebook.post_id || facebook.id || null,
      instagramPostId: instagram.id || null,
    };

    if (storyImageUrl) {
      const facebookStoryPhoto = await metaPost('/' + PAGE_ID + '/photos', {
        url: storyImageUrl,
        published: false,
      });
      const facebookStory = facebookStoryPhoto.id
        ? await metaPost('/' + PAGE_ID + '/photo_stories', { photo_id: facebookStoryPhoto.id })
        : null;

      const instagramStory = await publishInstagramContainer(await createInstagramContainer(
        storyImageUrl,
        '',
        'STORIES',
        {
          link_sticker: JSON.stringify({ link: deal.booking_link || 'https://texascheapflights.com/deal/' + deal.id }),
        },
      ));

      result.facebookStoryId = facebookStory?.id || null;
      result.instagramStoryId = instagramStory.id || null;
    }

    if (
      env('META_COMMENT_SNAPSHOT').toLowerCase() === 'true'
      && result.facebookPostId
      // Without Google's average there is no savings claim to show.
      && payload.social_context.savings.reference_price
    ) {
      const comment = await metaPost('/' + result.facebookPostId + '/comments', {
        message: payload.social_context.google_flights_snapshot.comment_text,
        attachment_url: payload.social_context.savings_snapshot_card_url,
      });
      result.facebookCommentId = comment.id || null;
    }

    return result;
  } catch (error) {
    if (!live.length && error instanceof MetaRejection) {
      await releaseDeal(deal.id);
      throw error;
    }
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error((live.length ? 'Already live: ' + live.join(', ') + '. ' : 'Check Facebook before retrying. ')
      + 'The deal stays marked as posted so it cannot be duplicated. ' + reason);
  }
}
