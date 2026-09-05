import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { MarkNotificationsRead } from "@/components/forms";
import { EmptyState } from "@/components/ui";
import { requirePageUser } from "@/lib/auth";
import { relativeTime } from "@/lib/format";

export default async function NotificationsPage() {
  const user = await requirePageUser();
  const rows = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, user.id))
    .orderBy(desc(notifications.createdAt));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ember">Alerts</p>
          <h1 className="font-display text-4xl">Notifications</h1>
        </div>
        <MarkNotificationsRead />
      </div>
      {rows.length === 0 ? (
        <EmptyState title="All quiet" body="Requests, sessions, and credits will appear here." />
      ) : (
        <div className="space-y-3">
          {rows.map((item) => (
            <article key={item.id} className={`card p-4 ${item.readAt ? "opacity-70" : ""}`}>
              <p className="font-semibold">{item.title}</p>
              <p className="text-sm text-ink-soft">{item.body}</p>
              <div className="mt-2 flex justify-between text-xs text-ink-soft">
                <span>{relativeTime(item.createdAt)}</span>
                {item.link ? (
                  <Link href={item.link} className="text-pine">
                    Open
                  </Link>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
