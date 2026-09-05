import Link from "next/link";
import { desc, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { exchanges, skills, users } from "@/db/schema";
import { EmptyState } from "@/components/ui";
import { requirePageUser } from "@/lib/auth";
import { minutesLabel, titleCase } from "@/lib/format";

export default async function ExchangesPage() {
  const user = await requirePageUser();
  const rows = await db
    .select()
    .from(exchanges)
    .where(or(eq(exchanges.userAId, user.id), eq(exchanges.userBId, user.id)))
    .orderBy(desc(exchanges.updatedAt));
  const people = await db.select({ id: users.id, name: users.name, username: users.username }).from(users);
  const skillRows = await db.select().from(skills);
  const nameOf = (id: number) => people.find((p) => p.id === id)?.name ?? "Member";
  const skillOf = (id: number) => skillRows.find((s) => s.id === id)?.name ?? "Skill";

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ember">Exchanges</p>
        <h1 className="font-display text-4xl">Active trades</h1>
      </div>
      {rows.length === 0 ? (
        <EmptyState title="No exchanges yet" body="Accept a request to open a shared workspace." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((ex) => {
            const other = ex.userAId === user.id ? ex.userBId : ex.userAId;
            return (
              <Link key={ex.id} href={`/exchanges/${ex.id}`} className="card p-5">
                <p className="font-display text-2xl">{nameOf(other)}</p>
                <p className="mt-1 text-sm text-ink-soft">
                  {skillOf(ex.skillAToBId)} ↔ {skillOf(ex.skillBToAId)}
                </p>
                <p className="mt-3 text-sm">
                  {titleCase(ex.status)} · {minutesLabel(ex.completedMinutes)} of {minutesLabel(ex.plannedMinutes)}
                </p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
