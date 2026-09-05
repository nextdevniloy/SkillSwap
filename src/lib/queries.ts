import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { profiles, skills, userSkills, users } from "@/db/schema";
import { computeMatchScore, toMatchPerson, type MatchPerson, type MatchSkill } from "@/lib/matching";

export type DiscoverFilters = {
  skillId?: number;
  categoryId?: number;
  level?: string;
  location?: string;
  language?: string;
  mode?: string;
  minRating?: number;
  minMatch?: number;
  q?: string;
};

export async function loadMatchPeople(userIds?: number[]) {
  const userRows = await db
    .select({
      id: users.id,
      timezone: profiles.timezone,
      location: profiles.location,
      languages: profiles.languages,
      availability: profiles.availability,
      trustScore: profiles.trustScore,
      averageRating: profiles.averageRating,
      name: users.name,
      username: users.username,
      photoUrl: profiles.photoUrl,
      bio: profiles.bio,
      status: users.status,
    })
    .from(users)
    .innerJoin(profiles, eq(profiles.userId, users.id));

  const skillRows = await db
    .select({
      userId: userSkills.userId,
      skillId: userSkills.skillId,
      skillName: skills.name,
      categoryId: skills.categoryId,
      type: userSkills.skillType,
      level: userSkills.level,
    })
    .from(userSkills)
    .innerJoin(skills, eq(userSkills.skillId, skills.id));

  const skillsByUser = new Map<number, MatchSkill[]>();
  for (const row of skillRows) {
    const list = skillsByUser.get(row.userId) ?? [];
    list.push({
      skillId: row.skillId,
      skillName: row.skillName,
      categoryId: row.categoryId,
      type: row.type,
      level: row.level,
    });
    skillsByUser.set(row.userId, list);
  }

  const people = userRows
    .filter((row) => row.status === "active")
    .filter((row) => !userIds || userIds.includes(row.id))
    .map((row) => ({
      row,
      person: toMatchPerson({
        id: row.id,
        timezone: row.timezone,
        location: row.location,
        languages: row.languages,
        availability: row.availability,
        trustScore: row.trustScore,
        averageRating: row.averageRating,
        skills: skillsByUser.get(row.id) ?? [],
      }),
    }));

  return people;
}

export async function matchAgainstUser(viewerId: number, filters: DiscoverFilters = {}) {
  const people = await loadMatchPeople();
  const viewer = people.find((p) => p.person.id === viewerId);
  if (!viewer) return [];

  return people
    .filter((p) => p.person.id !== viewerId)
    .map((p) => {
      const match = computeMatchScore(viewer.person, p.person);
      return { ...p, match };
    })
    .filter((p) => {
      if (filters.minMatch && p.match.score < filters.minMatch) return false;
      if (filters.minRating && (p.row.averageRating ?? 0) < filters.minRating) return false;
      if (filters.location && !(p.row.location || "").toLowerCase().includes(filters.location.toLowerCase())) {
        return false;
      }
      if (filters.language) {
        const langs = (p.row.languages || []).map((l) => l.toLowerCase());
        if (!langs.includes(filters.language.toLowerCase())) return false;
      }
      if (filters.mode && p.row.availability?.mode !== filters.mode && p.row.availability?.mode !== "hybrid") {
        return false;
      }
      if (filters.q) {
        const hay = `${p.row.name} ${p.row.username} ${p.row.bio ?? ""} ${p.person.skills.map((s) => s.skillName).join(" ")}`.toLowerCase();
        if (!hay.includes(filters.q.toLowerCase())) return false;
      }
      if (filters.skillId) {
        const has = p.person.skills.some((s) => s.skillId === filters.skillId);
        if (!has) return false;
      }
      if (filters.categoryId) {
        const has = p.person.skills.some((s) => s.categoryId === filters.categoryId);
        if (!has) return false;
      }
      if (filters.level) {
        const has = p.person.skills.some((s) => s.level === filters.level);
        if (!has) return false;
      }
      return true;
    })
    .sort((a, b) => b.match.score - a.match.score);
}

export async function getMatchPerson(userId: number): Promise<MatchPerson | null> {
  const people = await loadMatchPeople([userId]);
  return people[0]?.person ?? null;
}

export async function userPublicByUsername(username: string) {
  const [row] = await db
    .select()
    .from(users)
    .innerJoin(profiles, eq(profiles.userId, users.id))
    .where(and(eq(users.username, username), ne(users.status, "suspended")))
    .limit(1);
  return row ?? null;
}
