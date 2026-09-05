import { desc, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { learningSessions, skills, users } from "@/db/schema";
import { CompleteSessionButton } from "@/components/forms";
import { EmptyState } from "@/components/ui";
import { requirePageUser } from "@/lib/auth";
import { formatDateTime, titleCase } from "@/lib/format";

export default async function SessionsPage() {
  const user = await requirePageUser();
  const rows = await db
    .select()
    .from(learningSessions)
    .where(or(eq(learningSessions.teacherId, user.id), eq(learningSessions.learnerId, user.id)))
    .orderBy(desc(learningSessions.startsAt));
  const people = await db.select({ id: users.id, name: users.name }).from(users);
  const skillRows = await db.select().from(skills);
  const nameOf = (id: number) => people.find((p) => p.id === id)?.name ?? "Member";
  const skillOf = (id: number) => skillRows.find((s) => s.id === id)?.name ?? "Skill";

  const byDay = new Map<string, typeof rows>();
  for (const session of rows) {
    const key = session.startsAt.toISOString().slice(0, 10);
    byDay.set(key, [...(byDay.get(key) ?? []), session]);
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ember">Sessions</p>
        <h1 className="font-display text-4xl">Calendar</h1>
      </div>
      {rows.length === 0 ? (
        <EmptyState title="No sessions" body="Schedule from an accepted exchange." />
      ) : (
        <div className="space-y-6">
          {[...byDay.entries()].map(([day, list]) => (
            <section key={day}>
              <h2 className="font-display text-2xl">{day}</h2>
              <div className="mt-3 space-y-3">
                {list.map((session) => (
                  <article key={session.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
                    <div>
                      <p className="font-semibold">
                        {skillOf(session.skillId)} · {titleCase(session.status)}
                      </p>
                      <p className="text-sm text-ink-soft">
                        {formatDateTime(session.startsAt)} · {nameOf(session.teacherId)} → {nameOf(session.learnerId)}
                      </p>
                    </div>
                    {session.status === "scheduled" || session.status === "in_progress" ? (
                      <CompleteSessionButton id={session.id} />
                    ) : null}
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
