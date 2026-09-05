import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { computeMatchScore, type MatchPerson } from "@/lib/matching";

function person(partial: Partial<MatchPerson> & { id: number; skills: MatchPerson["skills"] }): MatchPerson {
  return {
    timezone: "America/New_York",
    location: "New York, USA",
    languages: ["English"],
    availability: {
      days: ["monday", "tuesday", "wednesday", "thursday"],
      windows: ["evening"],
      mode: "online",
    },
    trustScore: 80,
    averageRating: 4.7,
    ...partial,
  };
}

describe("matching algorithm", () => {
  const alex = person({
    id: 1,
    skills: [
      { skillId: 1, skillName: "Laravel", categoryId: 1, type: "teach", level: "expert" },
      { skillId: 2, skillName: "React", categoryId: 1, type: "learn", level: "beginner" },
    ],
  });
  const jordan = person({
    id: 2,
    skills: [
      { skillId: 2, skillName: "React", categoryId: 1, type: "teach", level: "advanced" },
      { skillId: 1, skillName: "Laravel", categoryId: 1, type: "learn", level: "beginner" },
    ],
  });

  it("scores a reciprocal teach/learn pair very highly", () => {
    const result = computeMatchScore(alex, jordan);
    assert.equal(result.score >= 85, true, `expected high score, got ${result.score}`);
    assert.equal(
      result.reasons.some((r) => r.code === "you_teach"),
      true,
    );
    assert.equal(
      result.reasons.some((r) => r.code === "they_teach"),
      true,
    );
    assert.equal(result.offeredToThem.length, 1);
    assert.equal(result.offeredToYou.length, 1);
  });

  it("is deterministic", () => {
    const a = computeMatchScore(alex, jordan);
    const b = computeMatchScore(alex, jordan);
    assert.deepEqual(a, b);
  });

  it("does not invent a random percentage", () => {
    const oneWay = person({
      id: 3,
      skills: [{ skillId: 9, skillName: "Guitar", categoryId: 8, type: "teach", level: "advanced" }],
    });
    const result = computeMatchScore(alex, oneWay);
    assert.equal(result.score < 50, true);
    assert.equal(result.reasons.some((r) => r.code === "weak_skills"), true);
  });

  it("rewards closer timezones over distant ones", () => {
    const nearby = computeMatchScore(alex, jordan);
    const distant = computeMatchScore(
      alex,
      person({
        ...jordan,
        timezone: "Asia/Tokyo",
        location: "Tokyo, Japan",
      }),
    );
    assert.equal(nearby.breakdown.timezone > distant.breakdown.timezone, true);
    assert.equal(nearby.score > distant.score, true);
  });

  it("returns zero for matching yourself", () => {
    const result = computeMatchScore(alex, alex);
    assert.equal(result.score, 0);
  });
});
