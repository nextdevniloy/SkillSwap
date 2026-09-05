import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { reports, users } from "@/db/schema";
import { AdminReportForm } from "@/components/forms";
import { requirePageAdmin } from "@/lib/auth";
import { formatDateTime, titleCase } from "@/lib/format";

export default async function AdminReportsPage() {
  await requirePageAdmin();
  const rows = await db.select().from(reports).orderBy(desc(reports.createdAt));
  const people = await db.select({ id: users.id, name: users.name, email: users.email }).from(users);
  const nameOf = (id: number) => people.find((p) => p.id === id)?.name ?? "Member";

  return (
    <div className="space-y-6">
      <h1 className="font-display text-4xl">Safety reports</h1>
      <div className="space-y-4">
        {rows.map((report) => (
          <article key={report.id} className="card p-5">
            <p className="font-semibold">
              {nameOf(report.reporterId)} → {nameOf(report.reportedUserId)} · {titleCase(report.reason)} · {report.status}
            </p>
            <p className="mt-2 text-sm">{report.details}</p>
            <p className="mt-1 text-xs text-ink-soft">{formatDateTime(report.createdAt)}</p>
            <div className="mt-3">
              <AdminReportForm id={report.id} />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
