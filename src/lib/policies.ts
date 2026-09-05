import { and, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { conversations, exchangeRequests, exchanges } from "@/db/schema";
export { canAccessAdmin, isAdmin } from "@/lib/rules";

export async function canMessage(userId: number, otherId: number) {
  if (userId === otherId) return false;
  const [request] = await db
    .select({ id: exchangeRequests.id })
    .from(exchangeRequests)
    .where(
      and(
        or(
          and(eq(exchangeRequests.senderId, userId), eq(exchangeRequests.receiverId, otherId)),
          and(eq(exchangeRequests.senderId, otherId), eq(exchangeRequests.receiverId, userId)),
        ),
      ),
    )
    .limit(1);
  if (request) return true;
  const [exchange] = await db
    .select({ id: exchanges.id })
    .from(exchanges)
    .where(
      or(
        and(eq(exchanges.userAId, userId), eq(exchanges.userBId, otherId)),
        and(eq(exchanges.userAId, otherId), eq(exchanges.userBId, userId)),
      ),
    )
    .limit(1);
  return Boolean(exchange);
}

export async function getOrCreateConversation(userId: number, otherId: number) {
  const [a, b] = userId < otherId ? [userId, otherId] : [otherId, userId];
  const existing = await db
    .select()
    .from(conversations)
    .where(and(eq(conversations.userAId, a), eq(conversations.userBId, b)))
    .limit(1);
  if (existing[0]) return existing[0];
  const [created] = await db
    .insert(conversations)
    .values({ userAId: a, userBId: b })
    .returning();
  return created;
}

export function isExchangeParticipant(userId: number, exchange: { userAId: number; userBId: number }) {
  return userId === exchange.userAId || userId === exchange.userBId;
}

export function isRequestParticipant(
  userId: number,
  request: { senderId: number; receiverId: number },
) {
  return userId === request.senderId || userId === request.receiverId;
}
