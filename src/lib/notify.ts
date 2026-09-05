import { db } from "@/db";
import { notifications } from "@/db/schema";

export async function notify(input: {
  userId: number;
  type: string;
  title: string;
  body: string;
  link?: string;
}) {
  const [row] = await db
    .insert(notifications)
    .values({
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      link: input.link ?? null,
    })
    .returning();
  return row;
}

export async function notifyMany(
  userIds: number[],
  payload: { type: string; title: string; body: string; link?: string },
) {
  if (userIds.length === 0) return;
  await db.insert(notifications).values(
    userIds.map((userId) => ({
      userId,
      type: payload.type,
      title: payload.title,
      body: payload.body,
      link: payload.link ?? null,
    })),
  );
}
