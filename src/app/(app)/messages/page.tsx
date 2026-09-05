import Link from "next/link";
import { desc, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { conversations, messages, users } from "@/db/schema";
import { EmptyState } from "@/components/ui";
import { requirePageUser } from "@/lib/auth";
import { relativeTime } from "@/lib/format";

export default async function MessagesPage() {
  const user = await requirePageUser();
  const convos = await db
    .select()
    .from(conversations)
    .where(or(eq(conversations.userAId, user.id), eq(conversations.userBId, user.id)))
    .orderBy(desc(conversations.lastMessageAt));
  const people = await db.select({ id: users.id, name: users.name, username: users.username }).from(users);
  const lastMessages = await db.select().from(messages);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ember">Messages</p>
        <h1 className="font-display text-4xl">Working conversations</h1>
        <p className="text-ink-soft">Available after a request or exchange exists.</p>
      </div>
      {convos.length === 0 ? (
        <EmptyState title="No conversations" body="Send an exchange request to open a thread." />
      ) : (
        <div className="space-y-3">
          {convos.map((convo) => {
            const otherId = convo.userAId === user.id ? convo.userBId : convo.userAId;
            const other = people.find((p) => p.id === otherId);
            const last = lastMessages
              .filter((m) => m.conversationId === convo.id)
              .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];
            return (
              <Link key={convo.id} href={`/messages/${convo.id}`} className="card flex items-center justify-between gap-4 p-5">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{other?.name}</p>
                  <p className="truncate text-sm text-ink-soft">{last?.body ?? "No messages yet"}</p>
                </div>
                <span className="shrink-0 text-xs text-ink-soft">{relativeTime(convo.lastMessageAt)}</span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
