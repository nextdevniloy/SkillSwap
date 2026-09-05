import { count, eq, sum } from "drizzle-orm";
import { db } from "@/db";
import {
  exchangeRequests,
  exchanges,
  learningSessions,
  reports,
  skills,
  timeCreditTransactions,
  users,
} from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  const { user, error } = await requireAdmin();
  if (!user) return jsonError(error ?? "Forbidden", error === "Unauthorized" ? 401 : 403);

  const [userCount] = await db.select({ value: count() }).from(users);
  const [activeUsers] = await db.select({ value: count() }).from(users).where(eq(users.status, "active"));
  const [skillCount] = await db.select({ value: count() }).from(skills);
  const [exchangeCount] = await db.select({ value: count() }).from(exchanges);
  const [completedEx] = await db.select({ value: count() }).from(exchanges).where(eq(exchanges.status, "completed"));
  const [cancelledEx] = await db.select({ value: count() }).from(exchanges).where(eq(exchanges.status, "cancelled"));
  const [sessionCount] = await db.select({ value: count() }).from(learningSessions);
  const [openReports] = await db.select({ value: count() }).from(reports).where(eq(reports.status, "open"));
  const [credits] = await db
    .select({ value: sum(timeCreditTransactions.amountHundredths) })
    .from(timeCreditTransactions)
    .where(eq(timeCreditTransactions.direction, "earn"));
  const [pendingReq] = await db
    .select({ value: count() })
    .from(exchangeRequests)
    .where(eq(exchangeRequests.status, "pending"));

  return jsonOk({
    totalUsers: Number(userCount.value),
    activeUsers: Number(activeUsers.value),
    totalSkills: Number(skillCount.value),
    totalExchanges: Number(exchangeCount.value),
    completedExchanges: Number(completedEx.value),
    cancelledExchanges: Number(cancelledEx.value),
    totalSessions: Number(sessionCount.value),
    activeReports: Number(openReports.value),
    totalTimeCreditsExchanged: Number(credits.value ?? 0) / 100,
    pendingRequests: Number(pendingReq.value),
    generatedAt: new Date().toISOString(),
  });
}
