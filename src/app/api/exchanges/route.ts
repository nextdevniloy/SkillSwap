import { desc, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { exchanges } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);
  const rows = await db
    .select()
    .from(exchanges)
    .where(or(eq(exchanges.userAId, user.id), eq(exchanges.userBId, user.id)))
    .orderBy(desc(exchanges.updatedAt));
  return jsonOk({ exchanges: rows });
}
