import type { Availability, MeetingMode, SkillLevel } from "@/db/schema";

export const LEVEL_RANK: Record<SkillLevel, number> = {
  beginner: 1,
  intermediate: 2,
  advanced: 3,
  expert: 4,
};

export const TZ_OFFSET_HOURS: Record<string, number> = {
  "Pacific/Honolulu": -10,
  "America/Anchorage": -9,
  "America/Los_Angeles": -8,
  "America/Denver": -7,
  "America/Chicago": -6,
  "America/Mexico_City": -6,
  "America/New_York": -5,
  "America/Toronto": -5,
  "America/Bogota": -5,
  "America/Sao_Paulo": -3,
  UTC: 0,
  "Europe/London": 0,
  "Africa/Lagos": 1,
  "Europe/Paris": 1,
  "Europe/Berlin": 1,
  "Europe/Amsterdam": 1,
  "Africa/Cairo": 2,
  "Europe/Helsinki": 2,
  "Europe/Istanbul": 3,
  "Africa/Nairobi": 3,
  "Asia/Dubai": 4,
  "Asia/Kolkata": 5.5,
  "Asia/Dhaka": 6,
  "Asia/Bangkok": 7,
  "Asia/Jakarta": 7,
  "Asia/Singapore": 8,
  "Asia/Shanghai": 8,
  "Asia/Hong_Kong": 8,
  "Asia/Tokyo": 9,
  "Asia/Seoul": 9,
  "Australia/Sydney": 10,
  "Pacific/Auckland": 12,
};

export type MatchSkill = {
  skillId: number;
  skillName: string;
  categoryId: number;
  type: "teach" | "learn";
  level: SkillLevel;
};

export type MatchPerson = {
  id: number;
  timezone: string;
  location: string;
  languages: string[];
  availability: Availability;
  trustScore: number;
  averageRating: number;
  skills: MatchSkill[];
};

export type MatchReason = {
  code: string;
  label: string;
  positive: boolean;
};

export type MatchBreakdown = {
  skill: number;
  level: number;
  timezone: number;
  availability: number;
  language: number;
  location: number;
  reputation: number;
};

export type MatchResult = {
  score: number;
  reasons: MatchReason[];
  breakdown: MatchBreakdown;
  offeredToThem: MatchSkill[];
  offeredToYou: MatchSkill[];
};

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

export function parseLocation(location: string) {
  const parts = location
    .split(",")
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);
  return {
    city: parts[0] ?? "",
    region: parts.length > 2 ? parts[1] : "",
    country: parts.length > 1 ? parts[parts.length - 1] : "",
  };
}

export function timezoneOffset(tz: string) {
  return TZ_OFFSET_HOURS[tz] ?? 0;
}

function modesCompatible(a: MeetingMode, b: MeetingMode) {
  if (a === "hybrid" || b === "hybrid") return true;
  return a === b;
}

function unique<T>(items: T[]) {
  return Array.from(new Set(items));
}

export function computeMatchScore(self: MatchPerson, other: MatchPerson): MatchResult {
  if (self.id === other.id) {
    return {
      score: 0,
      reasons: [{ code: "self", label: "You cannot match with yourself", positive: false }],
      breakdown: {
        skill: 0,
        level: 0,
        timezone: 0,
        availability: 0,
        language: 0,
        location: 0,
        reputation: 0,
      },
      offeredToThem: [],
      offeredToYou: [],
    };
  }

  const reasons: MatchReason[] = [];
  const selfTeach = self.skills.filter((s) => s.type === "teach");
  const selfLearn = self.skills.filter((s) => s.type === "learn");
  const otherTeach = other.skills.filter((s) => s.type === "teach");
  const otherLearn = other.skills.filter((s) => s.type === "learn");

  const offeredToThem = selfTeach.filter((teach) =>
    otherLearn.some((learn) => learn.skillId === teach.skillId),
  );
  const offeredToYou = otherTeach.filter((teach) =>
    selfLearn.some((learn) => learn.skillId === teach.skillId),
  );

  let skill = 0;
  if (offeredToThem.length > 0 && offeredToYou.length > 0) {
    skill = 40 + Math.min(6, (offeredToThem.length + offeredToYou.length - 2) * 2);
    reasons.push({ code: "you_teach", label: "You can teach what they want", positive: true });
    reasons.push({ code: "they_teach", label: "They can teach what you want", positive: true });
  } else if (offeredToThem.length > 0) {
    skill = 18 + Math.min(4, (offeredToThem.length - 1) * 2);
    reasons.push({ code: "you_teach", label: "You can teach what they want", positive: true });
  } else if (offeredToYou.length > 0) {
    skill = 18 + Math.min(4, (offeredToYou.length - 1) * 2);
    reasons.push({ code: "they_teach", label: "They can teach what you want", positive: true });
  } else {
    const selfCats = unique(self.skills.map((s) => s.categoryId));
    const otherCats = unique(other.skills.map((s) => s.categoryId));
    const overlap = selfCats.filter((id) => otherCats.includes(id)).length;
    skill = Math.min(10, overlap * 3);
    if (overlap > 0) {
      reasons.push({
        code: "category",
        label: " overlapping interest categories",
        positive: true,
      });
      reasons[reasons.length - 1].label = "Shared interest categories";
    } else {
      reasons.push({
        code: "weak_skills",
        label: "Limited direct skill overlap",
        positive: false,
      });
    }
  }
  skill = clamp(skill, 0, 46);

  let level = 0;
  const pairs = [
    ...offeredToThem.map((teach) => {
      const learn = otherLearn.find((item) => item.skillId === teach.skillId)!;
      return { teach, learn };
    }),
    ...offeredToYou.map((teach) => {
      const learn = selfLearn.find((item) => item.skillId === teach.skillId)!;
      return { teach, learn };
    }),
  ];
  if (pairs.length > 0) {
    const avg = pairs.reduce((sum, pair) => {
      const gap = LEVEL_RANK[pair.teach.level] - LEVEL_RANK[pair.learn.level];
      if (gap >= 1) return sum + 12;
      if (gap === 0) return sum + 8;
      return sum + 3;
    }, 0) / pairs.length;
    level = clamp(avg, 0, 12);
    if (avg >= 8) {
      reasons.push({
        code: "level",
        label: "Compatible skill levels for teaching",
        positive: true,
      });
    }
  }

  const tzDiff = Math.abs(timezoneOffset(self.timezone) - timezoneOffset(other.timezone));
  let timezone = 0;
  if (tzDiff <= 2) timezone = 10;
  else if (tzDiff <= 4) timezone = 7;
  else if (tzDiff <= 6) timezone = 4;
  else if (tzDiff <= 9) timezone = 2;
  if (timezone >= 7) {
    reasons.push({ code: "timezone", label: "Compatible timezone", positive: true });
  } else if (timezone === 0) {
    reasons.push({ code: "timezone_gap", label: "Wide timezone gap", positive: false });
  }

  const dayOverlap = self.availability.days.filter((day) =>
    other.availability.days.includes(day),
  ).length;
  const windowOverlap = self.availability.windows.filter((window) =>
    other.availability.windows.includes(window),
  ).length;
  const modeOk = modesCompatible(self.availability.mode, other.availability.mode);
  let availability = 0;
  if (dayOverlap > 0) availability += Math.min(6, dayOverlap * 1.5);
  if (windowOverlap > 0) availability += Math.min(3, windowOverlap);
  if (modeOk) availability += 1;
  availability = clamp(availability, 0, 10);
  if (dayOverlap >= 2 && windowOverlap >= 1) {
    reasons.push({ code: "availability", label: "Similar availability", positive: true });
  }
  if (!modeOk) {
    reasons.push({
      code: "mode",
      label: "Different meeting preferences",
      positive: false,
    });
  }

  const selfLangs = self.languages.map((l) => l.toLowerCase());
  const otherLangs = other.languages.map((l) => l.toLowerCase());
  const langOverlap = selfLangs.filter((lang) => otherLangs.includes(lang)).length;
  const language = clamp(langOverlap * 4, 0, 8);
  if (langOverlap > 0) {
    reasons.push({ code: "language", label: "Shared language", positive: true });
  }

  const locA = parseLocation(self.location);
  const locB = parseLocation(other.location);
  let location = 0;
  if (locA.city && locA.city === locB.city) location = 6;
  else if (locA.country && locA.country === locB.country) location = 3;
  if (
    self.availability.mode === "offline" &&
    other.availability.mode === "offline" &&
    locA.city !== locB.city
  ) {
    location = Math.max(0, location - 2);
  }
  if (location >= 6) {
    reasons.push({ code: "location", label: "Same city", positive: true });
  } else if (location >= 3) {
    reasons.push({ code: "country", label: "Same country", positive: true });
  }

  const trust = clamp(other.trustScore, 0, 100);
  const rating = clamp(other.averageRating, 0, 5);
  const reputation = clamp(trust * 0.05 + rating * 0.6, 0, 8);
  if (trust >= 70) {
    reasons.push({ code: "trust", label: "Strong reputation on the platform", positive: true });
  }

  const breakdown: MatchBreakdown = {
    skill: Math.round(skill * 10) / 10,
    level: Math.round(level * 10) / 10,
    timezone: Math.round(timezone * 10) / 10,
    availability: Math.round(availability * 10) / 10,
    language: Math.round(language * 10) / 10,
    location: Math.round(location * 10) / 10,
    reputation: Math.round(reputation * 10) / 10,
  };

  const score = clamp(
    Math.round(
      breakdown.skill +
        breakdown.level +
        breakdown.timezone +
        breakdown.availability +
        breakdown.language +
        breakdown.location +
        breakdown.reputation,
    ),
    0,
    100,
  );

  return { score, reasons, breakdown, offeredToThem, offeredToYou };
}

export function toMatchPerson(input: {
  id: number;
  timezone?: string | null;
  location?: string | null;
  languages?: string[] | null;
  availability?: Availability | null;
  trustScore?: number | null;
  averageRating?: number | null;
  skills: MatchSkill[];
}): MatchPerson {
  return {
    id: input.id,
    timezone: input.timezone || "UTC",
    location: input.location || "",
    languages: input.languages || [],
    availability: input.availability || {
      days: ["monday", "tuesday", "wednesday", "thursday", "friday"],
      windows: ["evening"],
      mode: "online",
    },
    trustScore: input.trustScore ?? 50,
    averageRating: input.averageRating ?? 0,
    skills: input.skills,
  };
}
