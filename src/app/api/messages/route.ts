import { and, desc, eq, isNull, ne, or } from "drizzle-orm";
import { db } from "@/db";
import { conversations, messages } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/http";
import { canMessage, getOrCreateConversation } from "@/lib/policies";
import { messageSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);
  const conversationId = Number(new URL(request.url).searchParams.get("conversationId") || 0);
  if (conversationId) {
    const [convo] = await db.select().from(conversations).where(eq(conversations.id, conversationId)).limit(1);
    if (!convo || (convo.userAId !== user.id && convo.userBId !== user.id)) return jsonError("Forbidden", 403);
    const rows = await db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(messages.createdAt);
    await db
      .update(messages)
      .set({ readAt: new Date() })
      .where(
        and(
          eq(messages.conversationId, conversationId),
          ne(messages.senderId, user.id),
          isNull(messages.readAt),
        ),
      );
    return jsonOk({ messages: rows, conversation: convo });
  }

  const convos = await db
    .select()
    .from(conversations)
    .where(or(eq(conversations.userAId, user.id), eq(conversations.userBId, user.id)))
    .orderBy(desc(conversations.lastMessageAt));
  return jsonOk({ conversations: convos });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);
  const parsed = messageSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Invalid message", 422);
  if (!(await canMessage(user.id, parsed.data.userId))) {
    return jsonError("You can only message people you have an exchange relationship with.", 403);
  }
  const convo = await getOrCreateConversation(user.id, parsed.data.userId);
  const [row] = await db
    .insert(messages)
    .values({ conversationId: convo.id, senderId: user.id, body: parsed.data.body })
    .returning();
  await db.update(conversations).set({ lastMessageAt: new Date() }).where(eq(conversations.id, convo.id));
  return jsonOk({ message: row }, 201);
}
