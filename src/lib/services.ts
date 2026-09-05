import { and, desc, eq, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  exchanges,
  learningSessions,
  profiles,
  reviews,
  skills,
  timeCreditAccounts,
  timeCreditTransactions,
  userSkills,
  users,
} from "@/db/schema";
import {
  InsufficientCreditsError,
  applyLedgerEntry,
  assertSufficientCredits,
  minutesToHundredths,
} from "@/lib/credits";
import { notify } from "@/lib/notify";
import { computeTrustScore, overallSessionRating } from "@/lib/reputation";

export async function grantCredits(input: {
  userId: number;
  amountHundredths: number;
  direction: "earn" | "spend" | "adjust" | "signup";
  description: string;
  sessionId?: number;
}) {
  return db.transaction(async (tx) => {
    const [account] = await tx
      .select()
      .from(timeCreditAccounts)
      .where(eq(timeCreditAccounts.userId, input.userId))
      .limit(1);
    if (!account) throw new Error("Credit account missing");

    await tx.execute(
      sql`select id from time_credit_accounts where id = ${account.id} for update`,
    );

    const delta =
      input.direction === "spend" ? -Math.abs(input.amountHundredths) : Math.abs(input.amountHundredths);
    if (input.direction === "spend") {
      assertSufficientCredits(account.balanceHundredths, Math.abs(delta));
    }
    const next = applyLedgerEntry(account.balanceHundredths, delta);
    await tx
      .update(timeCreditAccounts)
      .set({ balanceHundredths: next, updatedAt: new Date() })
      .where(eq(timeCreditAccounts.id, account.id));
    const [row] = await tx
      .insert(timeCreditTransactions)
      .values({
        accountId: account.id,
        userId: input.userId,
        direction: input.direction,
        amountHundredths: Math.abs(input.amountHundredths),
        balanceAfter: next,
        sessionId: input.sessionId ?? null,
        description: input.description,
      })
      .returning();
    return row;
  });
}

export async function transferSessionCredits(input: {
  teacherId: number;
  learnerId: number;
  minutes: number;
  sessionId: number;
}) {
  const amount = minutesToHundredths(input.minutes);
  if (amount <= 0) throw new Error("Invalid session duration");

  return db.transaction(async (tx) => {
    const accounts = await tx
      .select()
      .from(timeCreditAccounts)
      .where(
        or(
          eq(timeCreditAccounts.userId, input.teacherId),
          eq(timeCreditAccounts.userId, input.learnerId),
        ),
      );
    const teacher = accounts.find((a) => a.userId === input.teacherId);
    const learner = accounts.find((a) => a.userId === input.learnerId);
    if (!teacher || !learner) throw new Error("Credit account missing");

    await tx.execute(
      sql`select id from time_credit_accounts where id in (${teacher.id}, ${learner.id}) for update`,
    );

    assertSufficientCredits(learner.balanceHundredths, amount);
    const learnerNext = applyLedgerEntry(learner.balanceHundredths, -amount);
    const teacherNext = applyLedgerEntry(teacher.balanceHundredths, amount);

    await tx
      .update(timeCreditAccounts)
      .set({ balanceHundredths: learnerNext, updatedAt: new Date() })
      .where(eq(timeCreditAccounts.id, learner.id));
    await tx
      .update(timeCreditAccounts)
      .set({ balanceHundredths: teacherNext, updatedAt: new Date() })
      .where(eq(timeCreditAccounts.id, teacher.id));

    await tx.insert(timeCreditTransactions).values([
      {
        accountId: learner.id,
        userId: input.learnerId,
        direction: "spend",
        amountHundredths: amount,
        balanceAfter: learnerNext,
        sessionId: input.sessionId,
        description: `Spent on learning session #${input.sessionId}`,
      },
      {
        accountId: teacher.id,
        userId: input.teacherId,
        direction: "earn",
        amountHundredths: amount,
        balanceAfter: teacherNext,
        sessionId: input.sessionId,
        description: `Earned teaching session #${input.sessionId}`,
      },
    ]);

    return { amount, learnerNext, teacherNext };
  });
}

export async function recalculateReputation(userId: number) {
  const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);
  if (!profile) return;

  const userReviews = await db.select().from(reviews).where(eq(reviews.revieweeId, userId));
  const averageRating =
    userReviews.length === 0
      ? 0
      : userReviews.reduce((sum, review) => sum + overallSessionRating(review), 0) /
        userReviews.length;

  const completed = await db
    .select({ id: learningSessions.id })
    .from(learningSessions)
    .where(
      and(
        eq(learningSessions.status, "completed"),
        or(eq(learningSessions.teacherId, userId), eq(learningSessions.learnerId, userId)),
      ),
    );
  const cancelled = await db
    .select({ id: learningSessions.id })
    .from(learningSessions)
    .where(
      and(
        eq(learningSessions.status, "cancelled"),
        or(eq(learningSessions.teacherId, userId), eq(learningSessions.learnerId, userId)),
      ),
    );
  const noShows = await db
    .select({ id: learningSessions.id })
    .from(learningSessions)
    .where(
      and(
        eq(learningSessions.status, "no_show"),
        or(eq(learningSessions.teacherId, userId), eq(learningSessions.learnerId, userId)),
      ),
    );
  const successful = await db
    .select({ id: exchanges.id })
    .from(exchanges)
    .where(
      and(
        eq(exchanges.status, "completed"),
        or(eq(exchanges.userAId, userId), eq(exchanges.userBId, userId)),
      ),
    );

  const trust = computeTrustScore({
    averageRating,
    reviewCount: userReviews.length,
    completedSessions: completed.length,
    cancelledSessions: cancelled.length,
    noShowSessions: noShows.length,
    successfulExchanges: successful.length,
  });

  await db
    .update(profiles)
    .set({
      averageRating: Math.round(averageRating * 100) / 100,
      reviewCount: userReviews.length,
      completedSessions: completed.length,
      cancelledSessions: cancelled.length,
      noShowSessions: noShows.length,
      successfulExchanges: successful.length,
      trustScore: trust.total,
      updatedAt: new Date(),
    })
    .where(eq(profiles.userId, userId));

  return trust;
}

export async function completeLearningSession(sessionId: number, actorId: number) {
  const [session] = await db
    .select()
    .from(learningSessions)
    .where(eq(learningSessions.id, sessionId))
    .limit(1);
  if (!session) throw new Error("Session not found");
  if (session.teacherId !== actorId && session.learnerId !== actorId) {
    throw new Error("Forbidden");
  }
  if (session.status === "completed") return session;
  if (session.status === "cancelled" || session.status === "no_show") {
    throw new Error("Session is no longer active");
  }

  if (!session.creditsApplied) {
    try {
      await transferSessionCredits({
        teacherId: session.teacherId,
        learnerId: session.learnerId,
        minutes: session.durationMinutes,
        sessionId: session.id,
      });
    } catch (error) {
      if (error instanceof InsufficientCreditsError) throw error;
      throw error;
    }
  }

  await db
    .update(learningSessions)
    .set({
      status: "completed",
      creditsApplied: true,
      updatedAt: new Date(),
    })
    .where(eq(learningSessions.id, session.id));

  const [exchange] = await db
    .select()
    .from(exchanges)
    .where(eq(exchanges.id, session.exchangeId))
    .limit(1);
  if (exchange) {
    const completedMinutes = exchange.completedMinutes + session.durationMinutes;
    const nextStatus =
      completedMinutes >= exchange.plannedMinutes ? "completed" : "active";
    await db
      .update(exchanges)
      .set({
        completedMinutes,
        status: nextStatus,
        updatedAt: new Date(),
      })
      .where(eq(exchanges.id, exchange.id));
  }

  await recalculateReputation(session.teacherId);
  await recalculateReputation(session.learnerId);

  const [skill] = await db.select().from(skills).where(eq(skills.id, session.skillId)).limit(1);
  await notify({
    userId: session.teacherId,
    type: "session_completed",
    title: "Session completed",
    body: `Your ${skill?.name ?? "skill"} session was marked complete. Time credits were added.`,
    link: "/credits",
  });
  await notify({
    userId: session.learnerId,
    type: "session_completed",
    title: "Session completed",
    body: `Your ${skill?.name ?? "skill"} session was marked complete. Time credits were spent.`,
    link: "/credits",
  });
  await notify({
    userId: session.teacherId,
    type: "credit_received",
    title: "Time credits received",
    body: `You earned credits for teaching ${skill?.name ?? "a skill"}.`,
    link: "/credits",
  });

  const [updated] = await db
    .select()
    .from(learningSessions)
    .where(eq(learningSessions.id, session.id));
  return updated;
}

export async function loadUserSkillCards(userId: number) {
  return db
    .select({
      id: userSkills.id,
      skillId: userSkills.skillId,
      skillType: userSkills.skillType,
      level: userSkills.level,
      yearsExperience: userSkills.yearsExperience,
      description: userSkills.description,
      skillName: skills.name,
      skillSlug: skills.slug,
      categoryId: skills.categoryId,
    })
    .from(userSkills)
    .innerJoin(skills, eq(userSkills.skillId, skills.id))
    .where(eq(userSkills.userId, userId))
    .orderBy(userSkills.skillType, skills.name);
}

export async function maybeSendSessionReminders() {
  const now = new Date();
  const soon = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const upcoming = await db
    .select()
    .from(learningSessions)
    .where(
      and(
        eq(learningSessions.status, "scheduled"),
        eq(learningSessions.reminderSent, false),
      ),
    );
  for (const session of upcoming) {
    if (session.startsAt.getTime() > soon.getTime() || session.startsAt.getTime() < now.getTime()) {
      continue;
    }
    await notify({
      userId: session.teacherId,
      type: "session_reminder",
      title: "Session starts soon",
      body: "You have a SkillSwap session in the next 24 hours.",
      link: "/sessions",
    });
    await notify({
      userId: session.learnerId,
      type: "session_reminder",
      title: "Session starts soon",
      body: "You have a SkillSwap session in the next 24 hours.",
      link: "/sessions",
    });
    await db
      .update(learningSessions)
      .set({ reminderSent: true })
      .where(eq(learningSessions.id, session.id));
  }
}

export async function latestActivity(userId: number, limit = 8) {
  return db
    .select()
    .from(timeCreditTransactions)
    .where(eq(timeCreditTransactions.userId, userId))
    .orderBy(desc(timeCreditTransactions.createdAt))
    .limit(limit);
}
