import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { timeCreditAccounts, timeCreditTransactions } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);
  const [account] = await db
    .select()
    .from(timeCreditAccounts)
    .where(eq(timeCreditAccounts.userId, user.id))
    .limit(1);
  const txs = await db
    .select()
    .from(timeCreditTransactions)
    .where(eq(timeCreditTransactions.userId, user.id))
    .orderBy(desc(timeCreditTransactions.createdAt));
  return jsonOk({
    balanceHundredths: account?.balanceHundredths ?? 0,
    transactions: txs,
  });
}
