import { googleAverage } from './deal-showcase';

/** A fare is rare when it costs 30% or less of Google's average: 70% off or better. */
const RARE_PRICE_RATIO = 0.3;

/**
 * Whether to offer Eddie a same-day alert. 'average' means the price proves it.
 * 'score' means the source gave no average, so only the AI score says so.
 */
export function rareReason(deal: { price?: number | null; score?: number | null; raw_title?: string | null }): 'average' | 'score' | null {
  const title = deal.raw_title || '';
  if (!deal.price || deal.price <= 0 || title.includes('[TEST]')) return null;
  if (title.includes('(Google average $')) {
    // The AI rereads the price. If it differs from the one Google gave us, trust neither.
    if (!title.includes(` for $${deal.price} (Google average $`)) return null;
    const average = googleAverage(deal);
    return average && deal.price <= average * RARE_PRICE_RATIO ? 'average' : null;
  }
  return (deal.score ?? 0) >= 9 ? 'score' : null;
}
