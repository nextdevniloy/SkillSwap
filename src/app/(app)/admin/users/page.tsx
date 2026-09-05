import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles, reports, users } from "@/db/schema";
import { AdminUserButton } from "@/components/forms";
import { requirePageAdmin } from "@/lib/auth";

export default async function AdminUsersPage() {
  await requirePageAdmin();
  const rows = await db
    .select({
      user: users,
      profile: profiles,
    })
    .from(users)
    .leftJoin(profiles, eq(profiles.userId, users.id))
    .orderBy(desc(users.createdAt));
  const reportRows = await db.select().from(reports);

  return (
    <div className="space-y-6">
      <h1 className="font-display text-4xl">Members</h1>
      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-paper-2 text-xs uppercase tracking-[0.12em] text-ink-soft">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th>Role</th>
              <th>Status</th>
              <th>Trust</th>
              <th>Reports</th>
              <th>Flags</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ user, profile }) => {
              const reportCount = reportRows.filter((r) => r.reportedUserId === user.id).length;
              const scheduled =
                (profile?.completedSessions ?? 0) +
                (profile?.cancelledSessions ?? 0) +
                (profile?.noShowSessions ?? 0);
              const cancelRate = scheduled === 0 ? 0 : (profile?.cancelledSessions ?? 0) / scheduled;
              const suspicious = reportCount >= 2 || cancelRate > 0.4;
              return (
                <tr key={user.id} className="border-t border-line">
                  <td className="px-4 py-3">
                    {user.name}
                    <div className="text-xs text-ink-soft">{user.email}</div>
                  </td>
                  <td>{user.role}</td>
                  <td>{user.status}</td>
                  <td>{Math.round(profile?.trustScore ?? 50)}</td>
                  <td>{reportCount}</td>
                  <td>{suspicious ? "Review activity" : "—"}</td>
                  <td>
                    {user.role === "admin" ? null : <AdminUserButton id={user.id} status={user.status} />}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
