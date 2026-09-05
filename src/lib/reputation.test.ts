import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { computeTrustScore } from "@/lib/reputation";

describe("trust score", () => {
  it("starts near neutral for new members", () => {
    const score = computeTrustScore({
      averageRating: 0,
      reviewCount: 0,
      completedSessions: 0,
      cancelledSessions: 0,
      noShowSessions: 0,
      successfulExchanges: 0,
    });
    assert.equal(score.total >= 45 && score.total <= 55, true);
  });

  it("increases with strong ratings and completed work", () => {
    const strong = computeTrustScore({
      averageRating: 4.9,
      reviewCount: 12,
      completedSessions: 18,
      cancelledSessions: 0,
      noShowSessions: 0,
      successfulExchanges: 6,
    });
    const weak = computeTrustScore({
      averageRating: 2.1,
      reviewCount: 8,
      completedSessions: 4,
      cancelledSessions: 6,
      noShowSessions: 4,
      successfulExchanges: 0,
    });
    assert.equal(strong.total > 80, true);
    assert.equal(weak.total < strong.total, true);
    assert.equal(strong.total !== weak.total, true);
  });
});
