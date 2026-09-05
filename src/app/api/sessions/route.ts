import { desc, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { learningSessions } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { assertLearnerCanAfford, userCanSeeExchange } from "@/lib/exchanges-service";
import { jsonError, jsonOk } from "@/lib/http";
import { notify } from "@/lib/notify";
import { sessionSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);
  const rows = await db
    .select()
    .from(learningSessions)
    .where(or(eq(learningSessions.teacherId, user.id), eq(learningSessions.learnerId, user.id)))
    .orderBy(desc(learningSessions.startsAt));
  return jsonOk({ sessions: rows });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);
  const parsed = sessionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid session", 422);

  const exchange = await userCanSeeExchange(user.id, parsed.data.exchangeId);
  if (!exchange) return jsonError("Forbidden", 403);
  if (parsed.data.teacherId === parsed.data.learnerId) {
    return jsonError("Teacher and learner must be different people.", 400);
  }
  const ids = [exchange.userAId, exchange.userBId];
  if (!ids.includes(parsed.data.teacherId) || !ids.includes(parsed.data.learnerId)) {
    return jsonError("Both participants must belong to this exchange.", 400);
  }
  try {
    await assertLearnerCanAfford(parsed.data.learnerId, parsed.data.durationMinutes);
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Not enough credits", 400);
  }

  const startsAt = new Date(parsed.data.startsAt);
  const endsAt = new Date(startsAt.getTime() + parsed.data.durationMinutes * 60 * 1000);
  const [session] = await db
    .insert(learningSessions)
    .values({
      exchangeId: parsed.data.exchangeId,
      teacherId: parsed.data.teacherId,
      learnerId: parsed.data.learnerId,
      skillId: parsed.data.skillId,
      startsAt,
      endsAt,
      durationMinutes: parsed.data.durationMinutes,
      meetingUrl: parsed.data.meetingUrl || null,
      notes: parsed.data.notes || null,
      status: "scheduled",
    })
    .returning();

  await db
    .update(learningSessions)
    .set({ status: "scheduled" })
    .where(eq(learningSessions.id, session.id));

  const { exchanges } = await import("@/db/schema");
  await db.update(exchanges).set({ status: "active", updatedAt: new Date() }).where(eq(exchanges.id, exchange.id));

  await notify({
    userId: parsed.data.teacherId === user.id ? parsed.data.learnerId : parsed.data.teacherId,
    type: "session_scheduled",
    title: "Session scheduled",
    body: "A new SkillSwap session is on the calendar.",
    link: "/sessions",
  });
  return jsonOk({ session }, 201);
}
