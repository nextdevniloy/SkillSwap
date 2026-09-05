import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { exchangeRequests } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { createExchangeRequest } from "@/lib/exchanges-service";
import { jsonError, jsonOk } from "@/lib/http";
import { exchangeRequestSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);
  const rows = await db
    .select()
    .from(exchangeRequests)
    .where(eq(exchangeRequests.receiverId, user.id))
    .orderBy(desc(exchangeRequests.createdAt));
  return jsonOk({ requests: rows });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);
  const parsed = exchangeRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid request", 422);
  try {
    const row = await createExchangeRequest({ ...parsed.data, senderId: user.id });
    return jsonOk({ request: row }, 201);
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Could not create request", 400);
  }
}
