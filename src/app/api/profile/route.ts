import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/http";
import { profileSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);
  const body = await request.json().catch(() => null);
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid profile", 422);

  await db.update(users).set({ name: parsed.data.name, updatedAt: new Date() }).where(eq(users.id, user.id));
  await db
    .update(profiles)
    .set({
      bio: parsed.data.bio,
      location: parsed.data.location,
      timezone: parsed.data.timezone,
      languages: parsed.data.languages,
      overallLevel: parsed.data.overallLevel,
      availability: parsed.data.availability,
      socialLinks: parsed.data.socialLinks,
      photoUrl: parsed.data.photoUrl || null,
      updatedAt: new Date(),
    })
    .where(eq(profiles.userId, user.id));
  return jsonOk({ ok: true });
}
