import { eq } from "drizzle-orm";
import { db } from "@/db";
import { learningSessions } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/http";
import { notify } from "@/lib/notify";
import { recalculateReputation } from "@/lib/services";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);
  const body = await request.json().catch(() => ({}));
  const noShow = Boolean(body?.noShow);
  const id = Number((await context.params).id);
  const [session] = await db.select().from(learningSessions).where(eq(learningSessions.id, id)).limit(1);
  if (!session) return jsonError("Not found", 404);
  if (session.teacherId !== user.id && session.learnerId !== user.id) return jsonError("Forbidden", 403);
  if (session.status === "completed") return jsonError("Completed sessions cannot be cancelled.", 400);

  await db
    .update(learningSessions)
    .set({ status: noShow ? "no_show" : "cancelled", updatedAt: new Date() })
    .where(eq(learningSessions.id, id));
  await recalculateReputation(session.teacherId);
  await recalculateReputation(session.learnerId);
  const other = user.id === session.teacherId ? session.learnerId : session.teacherId;
  await notify({
    userId: other,
    type: "session_cancelled",
    title: noShow ? "Session marked no-show" : "Session cancelled",
    body: "A scheduled session was updated.",
    link: "/sessions",
  });
  return jsonOk({ ok: true });
}
