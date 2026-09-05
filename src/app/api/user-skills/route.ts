import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { userSkills } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/http";
import { userSkillSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);
  const parsed = userSkillSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid skill", 422);

  await db
    .insert(userSkills)
    .values({ ...parsed.data, userId: user.id })
    .onConflictDoUpdate({
      target: [userSkills.userId, userSkills.skillId, userSkills.skillType],
      set: {
        level: parsed.data.level,
        yearsExperience: parsed.data.yearsExperience,
        description: parsed.data.description,
      },
    });
  return jsonOk({ ok: true });
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!id) return jsonError("Missing id", 422);
  await db.delete(userSkills).where(and(eq(userSkills.id, id), eq(userSkills.userId, user.id)));
  return jsonOk({ ok: true });
}
