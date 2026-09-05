import { and, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { learningSessions, reviews } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/http";
import { notify } from "@/lib/notify";
import { recalculateReputation } from "@/lib/services";
import { reviewSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);
  const parsed = reviewSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid review", 422);

  const [session] = await db
    .select()
    .from(learningSessions)
    .where(eq(learningSessions.id, parsed.data.sessionId))
    .limit(1);
  if (!session) return jsonError("Session not found", 404);
  if (session.status !== "completed") return jsonError("You can only review completed sessions.", 400);
  if (session.teacherId !== user.id && session.learnerId !== user.id) return jsonError("Forbidden", 403);

  const revieweeId = session.teacherId === user.id ? session.learnerId : session.teacherId;
  const [existing] = await db
    .select()
    .from(reviews)
    .where(and(eq(reviews.sessionId, session.id), eq(reviews.reviewerId, user.id)))
    .limit(1);
  if (existing) return jsonError("You already reviewed this session.", 409);

  const [row] = await db
    .insert(reviews)
    .values({ ...parsed.data, reviewerId: user.id, revieweeId })
    .returning();
  await recalculateReputation(revieweeId);
  await notify({
    userId: revieweeId,
    type: "new_review",
    title: "New review",
    body: `${user.name} left a review after your session.`,
    link: `/u/${user.username}`,
  });
  return jsonOk({ review: row }, 201);
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);
  const userId = Number(new URL(request.url).searchParams.get("userId") || user.id);
  const rows = await db.select().from(reviews).where(or(eq(reviews.revieweeId, userId), eq(reviews.reviewerId, userId)));
  return jsonOk({ reviews: rows });
}
