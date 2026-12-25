export type TripLengthBucket = 'weekend' | 'standard' | 'extended' | 'unknown';

export interface DiversityCandidate {
    origin: string;
    destination: string;
    airline?: string;
    start_date?: string;
    end_date?: string;
    price: number;
    score?: number;
    deal_type?: string;
}

export function normalizeDealDestination(destination: string): string {
    return destination
        .toLowerCase()
        .replace(/\([^)]*\)/g, '')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
}

export function getTripLengthBucket(startDate?: string, endDate?: string): TripLengthBucket {
    if (!startDate || !endDate) return 'unknown';

    const start = new Date(startDate);
    const end = new Date(endDate);
    const days = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;

    if (!Number.isFinite(days) || days <= 0) return 'unknown';
    if (days <= 4) return 'weekend';
    if (days <= 9) return 'standard';
    if (days <= 16) return 'extended';
    return 'unknown';
}

export function parseTravelDateRange(value?: string | null): { startDate?: string; endDate?: string } {
    if (!value) return {};

    const match = value.match(/(\d{4}-\d{2}-\d{2})\s*(?:to|[-–])\s*(\d{4}-\d{2}-\d{2})/i);
    return match ? { startDate: match[1], endDate: match[2] } : {};
}

/**
 * A repeat is allowed when the new candidate is clearly better than the
 * recent alert. This keeps a genuine fare drop eligible while stopping
 * ordinary rechecks from filling the alert stream.
 */
export function isMateriallyBetter(candidate: DiversityCandidate, existing: DiversityCandidate): boolean {
    const priceImprovement = candidate.price <= existing.price * 0.85;
    const scoreImprovement = typeof candidate.score === 'number'
        && typeof existing.score === 'number'
        && candidate.score >= existing.score + 2;
    const exceptionalType = candidate.deal_type === 'error_fare'
        && existing.deal_type !== 'error_fare'
        && (candidate.score ?? 0) >= 9;

    return priceImprovement || scoreImprovement || exceptionalType;
}

/**
 * Decides whether an incoming deal repeats recent alerts. Each cap only compares
 * the deal with the alerts it applies to, so an unrelated cheap fare cannot
 * block a real price drop.
 */
export function findFatigueReason(
    incoming: DiversityCandidate,
    recent: DiversityCandidate[],
): 'route' | 'destination' | 'trip-profile' | false {
    const destinationKey = normalizeDealDestination(incoming.destination);
    const profile = getTripLengthBucket(incoming.start_date, incoming.end_date);
    const sameOrigin = (deal: DiversityCandidate) =>
        deal.origin?.toUpperCase() === incoming.origin.toUpperCase();
    const sameDestination = recent.filter((deal) =>
        normalizeDealDestination(deal.destination) === destinationKey);
    const sameProfile = profile === 'unknown' ? [] : recent.filter((deal) =>
        sameOrigin(deal) && getTripLengthBucket(deal.start_date, deal.end_date) === profile);
    const notBetterThanAll = (deals: DiversityCandidate[]) =>
        deals.some((deal) => !isMateriallyBetter(incoming, deal));

    // Level 1: do not repeat the same route unless the new fare is clearly better.
    if (notBetterThanAll(sameDestination.filter(sameOrigin))) return 'route';
    // Level 2: cap repeats of one destination across Texas airports.
    if (sameDestination.length >= 2 && notBetterThanAll(sameDestination)) return 'destination';
    // Level 3: cap one airport's identical trip lengths. Unknown dates are excluded.
    if (sameProfile.length >= 3 && notBetterThanAll(sameProfile)) return 'trip-profile';
    return false;
}

/**
 * Keeps a small alert batch varied by route, destination, and trip profile.
 * A materially better fare remains eligible, even when it repeats one of those dimensions.
 */
export function selectDiverseCandidates<T extends DiversityCandidate>(
    candidates: T[],
    maxCandidates = 5,
): T[] {
    const selected: T[] = [];
    const destinationCounts = new Map<string, number>();
    const profileCounts = new Map<TripLengthBucket, number>();

    for (const candidate of candidates) {
        if (selected.length >= maxCandidates) break;

        const destinationKey = normalizeDealDestination(candidate.destination);
        const profile = getTripLengthBucket(candidate.start_date, candidate.end_date);
        const sameRoute = selected.filter((existing) =>
            existing.origin.toUpperCase() === candidate.origin.toUpperCase()
            && normalizeDealDestination(existing.destination) === destinationKey
        );
        const sameDestination = selected.filter((existing) =>
            normalizeDealDestination(existing.destination) === destinationKey
        );

        if (sameRoute.length > 0 && !sameRoute.some((existing) => isMateriallyBetter(candidate, existing))) {
            continue;
        }
        if ((destinationCounts.get(destinationKey) ?? 0) >= 1
            && !sameDestination.some((existing) => isMateriallyBetter(candidate, existing))) {
            continue;
        }
        if ((profileCounts.get(profile) ?? 0) >= 3
            && !selected.some((existing) => getTripLengthBucket(existing.start_date, existing.end_date) === profile
                && isMateriallyBetter(candidate, existing))) {
            continue;
        }

        selected.push(candidate);
        destinationCounts.set(destinationKey, (destinationCounts.get(destinationKey) ?? 0) + 1);
        profileCounts.set(profile, (profileCounts.get(profile) ?? 0) + 1);
    }

    return selected;
}
