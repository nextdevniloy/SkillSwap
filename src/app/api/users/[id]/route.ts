import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles, users } from "@/db/schema";
import { jsonError, jsonOk } from "@/lib/http";
import { loadUserSkillCards } from "@/lib/services";
import { getCurrentUser } from "@/lib/auth";
import { computeMatchScore } from "@/lib/matching";
import { getMatchPerson } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const userId = Number(id);
  if (!userId) return jsonError("Not found", 404);
  const [row] = await db
    .select()
    .from(users)
    .innerJoin(profiles, eq(profiles.userId, users.id))
    .where(eq(users.id, userId))
    .limit(1);
  if (!row) return jsonError("Not found", 404);

  const skills = await loadUserSkillCards(userId);
  const viewer = await getCurrentUser();
  let match = null;
  if (viewer) {
    const self = await getMatchPerson(viewer.id);
    const other = await getMatchPerson(userId);
    if (self && other) match = computeMatchScore(self, other);
  }
  return jsonOk({
    user: {
      id: row.users.id,
      name: row.users.name,
      username: row.users.username,
      profile: row.profiles,
      skills,
    },
    match,
  });
}
