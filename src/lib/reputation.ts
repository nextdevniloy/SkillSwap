export type ReputationStats = {
  averageRating: number;
  reviewCount: number;
  completedSessions: number;
  cancelledSessions: number;
  noShowSessions: number;
  successfulExchanges: number;
};

export type TrustBreakdown = {
  rating: number;
  volume: number;
  reliability: number;
  punctuality: number;
  reviews: number;
  exchanges: number;
  total: number;
  explanation: string[];
};

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

export function sessionRates(stats: ReputationStats) {
  const scheduled =
    stats.completedSessions + stats.cancelledSessions + stats.noShowSessions;
  const cancellationRate = scheduled === 0 ? 0 : stats.cancelledSessions / scheduled;
  const noShowRate = scheduled === 0 ? 0 : stats.noShowSessions / scheduled;
  return { scheduled, cancellationRate, noShowRate };
}

export function computeTrustScore(stats: ReputationStats): TrustBreakdown {
  const { cancellationRate, noShowRate, scheduled } = sessionRates(stats);
  const hasHistory = scheduled > 0 || stats.reviewCount > 0;

  const rating = hasHistory ? (clamp(stats.averageRating, 0, 5) / 5) * 35 : 17.5;
  const volume = Math.min(stats.completedSessions / 20, 1) * 20;
  const reliability = (1 - clamp(cancellationRate, 0, 1)) * 15;
  const punctuality = (1 - clamp(noShowRate, 0, 1)) * 15;
  const reviews = Math.min(stats.reviewCount / 15, 1) * 10;
  const exchanges = Math.min(stats.successfulExchanges / 10, 1) * 5;

  const total = clamp(
    Math.round((rating + volume + reliability + punctuality + reviews + exchanges) * 10) / 10,
    0,
    100,
  );

  const explanation: string[] = [];
  if (!hasHistory) {
    explanation.push("New members start near a neutral 50 until they complete sessions.");
  }
  if (stats.averageRating >= 4.5 && stats.reviewCount >= 3) {
    explanation.push("Consistently high partner ratings.");
  } else if (stats.reviewCount === 0) {
    explanation.push("No reviews yet — ratings will lift this score.");
  }
  if (stats.completedSessions >= 8) {
    explanation.push("Solid volume of completed sessions.");
  }
  if (cancellationRate <= 0.1 && scheduled >= 3) {
    explanation.push("Low cancellation rate.");
  } else if (cancellationRate > 0.25 && scheduled >= 3) {
    explanation.push("Cancellations are pulling the score down.");
  }
  if (noShowRate <= 0.05 && scheduled >= 3) {
    explanation.push("Excellent show-up record.");
  } else if (noShowRate > 0.15 && scheduled >= 3) {
    explanation.push("No-shows are reducing trust.");
  }
  if (stats.successfulExchanges >= 3) {
    explanation.push("Multiple successful skill exchanges.");
  }

  return {
    rating: Math.round(rating * 10) / 10,
    volume: Math.round(volume * 10) / 10,
    reliability: Math.round(reliability * 10) / 10,
    punctuality: Math.round(punctuality * 10) / 10,
    reviews: Math.round(reviews * 10) / 10,
    exchanges: Math.round(exchanges * 10) / 10,
    total,
    explanation,
  };
}

export function overallSessionRating(input: {
  rating: number;
  communication: number;
  knowledge: number;
  reliability: number;
  punctuality: number;
}) {
  return (
    (input.rating +
      input.communication +
      input.knowledge +
      input.reliability +
      input.punctuality) /
    5
  );
}
