export const bucket = 'scout-credit-claims';
const dayMs = 86400000;

// At most 120 discovery calls per billing cycle. Keep 40 credits untouched
// even when other tools consume the same account. Account reads are free.
export function allowance(account: any, now: Date) {
    const { plan_id, searches_per_month, total_searches_left, plan_renewal_date } = account;
    const date = now.toISOString().slice(0, 10);
    const days = (Date.parse(plan_renewal_date) - Date.parse(date)) / dayMs;
    if (plan_id !== 'free' || searches_per_month !== 250 ||
        !Number.isInteger(total_searches_left) || total_searches_left > 250 ||
        !Number.isInteger(days) || days < 1 || days > 31) return 0;
    // 27 full days plus at most four three-search days.
    const cap = days > 27 ? 3 : 4;
    return total_searches_left >= 40 + cap ? cap : 0;
}

export async function claimSearches(storage: any, date: string, count: number, cap: number) {
    let reserved = 0;
    // Atomic create, never overwrite. Retries and parallel workers share the same slots.
    for (let i = 0; i < cap && reserved < count; i++) {
        const {error} = await storage.from(bucket).upload(date + '/' + i + '.txt', 'reserved', {
            upsert: false, contentType: 'text/plain'
        });
        if (!error) reserved++;
        else if (Number(error.statusCode) !== 409 && error.error !== 'Duplicate') {
            throw new Error('Scout credit reservation unavailable');
        }
    }
    return reserved;
}

export function belowAverage(price: number, average: number) {
    return Number.isFinite(price) && price > 0 && Number.isFinite(average) && average > price;
}
