import Link from "next/link";
import { count, eq, sum } from "drizzle-orm";
import { db } from "@/db";
import {
  exchanges,
  learningSessions,
  reports,
  skills,
  timeCreditTransactions,
  users,
} from "@/db/schema";
import { Stat } from "@/components/ui";
import { requirePageAdmin } from "@/lib/auth";

export default async function AdminPage() {
  await requirePageAdmin();
  const [userCount] = await db.select({ value: count() }).from(users);
  const [activeUsers] = await db.select({ value: count() }).from(users).where(eq(users.status, "active"));
  const [skillCount] = await db.select({ value: count() }).from(skills);
  const [exchangeCount] = await db.select({ value: count() }).from(exchanges);
  const [completedEx] = await db.select({ value: count() }).from(exchanges).where(eq(exchanges.status, "completed"));
  const [cancelledEx] = await db.select({ value: count() }).from(exchanges).where(eq(exchanges.status, "cancelled"));
  const [sessionCount] = await db.select({ value: count() }).from(learningSessions);
  const [openReports] = await db.select({ value: count() }).from(reports).where(eq(reports.status, "open"));
  const [credits] = await db
    .select({ value: sum(timeCreditTransactions.amountHundredths) })
    .from(timeCreditTransactions)
    .where(eq(timeCreditTransactions.direction, "earn"));

  const max = Math.max(Number(userCount.value), 1);
  const bars = [
    { label: "Users", value: Number(userCount.value) },
    { label: "Exchanges", value: Number(exchangeCount.value) },
    { label: "Sessions", value: Number(sessionCount.value) },
    { label: "Skills", value: Number(skillCount.value) },
  ];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ember">Admin</p>
        <h1 className="font-display text-4xl">Platform pulse</h1>
      </div>
      <div className="flex flex-wrap gap-3 text-sm">
        <Link className="btn btn-ghost py-2" href="/admin/users">
          Users
        </Link>
        <Link className="btn btn-ghost py-2" href="/admin/skills">
          Skills
        </Link>
        <Link className="btn btn-ghost py-2" href="/admin/categories">
          Categories
        </Link>
        <Link className="btn btn-ghost py-2" href="/admin/reports">
          Reports
        </Link>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Stat label="Total users" value={`${userCount.value}`} />
        <Stat label="Active users" value={`${activeUsers.value}`} />
        <Stat label="Skills" value={`${skillCount.value}`} />
        <Stat label="Exchanges" value={`${exchangeCount.value}`} />
        <Stat label="Completed exchanges" value={`${completedEx.value}`} />
        <Stat label="Cancelled exchanges" value={`${cancelledEx.value}`} />
        <Stat label="Sessions" value={`${sessionCount.value}`} />
        <Stat label="Open reports" value={`${openReports.value}`} />
        <Stat label="Credits earned (all-time)" value={`${(Number(credits.value ?? 0) / 100).toFixed(2)} TC`} />
      </div>
      <section className="card p-6">
        <h2 className="font-display text-2xl">Volume snapshot</h2>
        <div className="mt-4 space-y-3">
          {bars.map((bar) => (
            <div key={bar.label}>
              <div className="mb-1 flex justify-between text-sm">
                <span>{bar.label}</span>
                <span>{bar.value}</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-paper-2">
                <div
                  className="h-full rounded-full bg-pine"
                  style={{ width: `${Math.min(100, (bar.value / max) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
