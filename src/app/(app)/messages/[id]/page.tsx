import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { conversations, messages, users } from "@/db/schema";
import { MessageForm } from "@/components/forms";
import { requirePageUser } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";

export default async function ConversationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requirePageUser();
  const id = Number((await params).id);
  const [convo] = await db.select().from(conversations).where(eq(conversations.id, id)).limit(1);
  if (!convo || (convo.userAId !== user.id && convo.userBId !== user.id)) notFound();
  const otherId = convo.userAId === user.id ? convo.userBId : convo.userAId;
  const [other] = await db.select().from(users).where(eq(users.id, otherId)).limit(1);
  const rows = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, id))
    .orderBy(messages.createdAt);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="font-display text-3xl">{other?.name}</h1>
      <div className="card space-y-3 p-5">
        {rows.length === 0 ? <p className="text-sm text-ink-soft">Say hello and propose a first session.</p> : null}
        {rows.map((message) => (
          <div
            key={message.id}
            className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${message.senderId === user.id ? "ml-auto bg-pine-dark text-paper" : "bg-paper-2"}`}
          >
            <p>{message.body}</p>
            <p className="mt-1 text-[11px] opacity-70">{formatDateTime(message.createdAt)}</p>
          </div>
        ))}
      </div>
      <MessageForm userId={otherId} />
    </div>
  );
}
