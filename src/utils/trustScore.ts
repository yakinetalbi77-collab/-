import { DealReview, UserRole } from '../types/marketplace';

export interface TrustMetrics {
  averageRating: number;
  reviewsCount: number;
  completedCount: number;
  trustScore: number; // 0-100 index
  trustPoints: number; // cumulative earned points
  badgeLabel: string;
  tier: 'elite' | 'trusted' | 'verified';
}

interface ComputeTrustInput {
  targetName: string;
  targetRole: UserRole;
  baseRating: number;
  baseCompletedCount: number;
  verifiedId: boolean;
  verifiedTicket?: boolean;
  reviews: DealReview[];
}

export function computeTrustMetrics({
  targetName,
  targetRole,
  baseRating,
  baseCompletedCount,
  verifiedId,
  verifiedTicket = false,
  reviews,
}: ComputeTrustInput): TrustMetrics {
  const matchingReviews = reviews.filter(
    (r) =>
      r.targetRole === targetRole &&
      r.targetName.trim().toLowerCase() === targetName.trim().toLowerCase(),
  );

  const extraCompleted = matchingReviews.length;
  const completedCount = baseCompletedCount + extraCompleted;

  // Blend baseline rating (weighted by 3 prior historical deals if baseCompletedCount > 0) with live reviews
  const priorWeight = Math.min(4, Math.max(1, baseCompletedCount > 0 ? 3 : 0));
  const reviewSum = matchingReviews.reduce((acc, r) => acc + r.rating, 0);
  const averageRatingRaw =
    matchingReviews.length > 0
      ? (baseRating * priorWeight + reviewSum) / (priorWeight + matchingReviews.length)
      : baseRating;
  const averageRating = Math.round(averageRatingRaw * 100) / 100;

  // Cumulative points: ID verification (120) + Ticket (60) + 35 pts per completed deal + bonus review points
  const reviewBonusPoints = matchingReviews.reduce(
    (acc, r) => acc + r.trustPointsAwarded,
    0,
  );
  const trustPoints =
    (verifiedId ? 120 : 0) +
    (verifiedTicket ? 60 : 0) +
    baseCompletedCount * 35 +
    reviewBonusPoints;

  // 0-100 normalized Trust Score
  const idScore = verifiedId ? 25 : 5;
  const ticketScore = verifiedTicket ? 10 : targetRole === 'merchant' ? 8 : 0;
  const experienceScore = Math.min(25, completedCount * 1.1);
  const ratingScore = Math.min(40, (averageRating / 5) * 40);
  const trustScore = Math.min(
    100,
    Math.round(idScore + ticketScore + experienceScore + ratingScore),
  );

  let tier: TrustMetrics['tier'] = 'verified';
  let badgeLabel = 'هوية موثقة';

  if (trustScore >= 94 && completedCount >= 15 && averageRating >= 4.8) {
    tier = 'elite';
    badgeLabel = 'موثوقية فائقة';
  } else if (trustScore >= 86 && completedCount >= 5) {
    tier = 'trusted';
    badgeLabel = 'شريك موثوق';
  }

  return {
    averageRating,
    reviewsCount: matchingReviews.length,
    completedCount,
    trustScore,
    trustPoints,
    badgeLabel,
    tier,
  };
}
