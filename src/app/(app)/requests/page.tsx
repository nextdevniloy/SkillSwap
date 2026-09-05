import { desc, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { exchangeRequests, skills, users } from "@/db/schema";
import { CancelRequestButton, RequestActions } from "@/components/forms";
import { EmptyState } from "@/components/ui";
import { requirePageUser } from "@/lib/auth";
import { minutesLabel } from "@/lib/format";

export default async function RequestsPage() {
  const user = await requirePageUser();
  const rows = await db
    .select({
      request: exchangeRequests,
      senderName: users.name,
      senderUsername: users.username,
    })
    .from(exchangeRequests)
    .innerJoin(users, eq(users.id, exchangeRequests.senderId))
    .where(or(eq(exchangeRequests.senderId, user.id), eq(exchangeRequests.receiverId, user.id)))
    .orderBy(desc(exchangeRequests.createdAt));

  const skillRows = await db.select().from(skills);
  const skillName = (id: number) => skillRows.find((s) => s.id === id)?.name ?? "Skill";
  const incoming = rows.filter((r) => r.request.receiverId === user.id);
  const outgoing = rows.filter((r) => r.request.senderId === user.id);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ember">Requests</p>
        <h1 className="font-display text-4xl">Exchange proposals</h1>
      </div>
      <section>
        <h2 className="font-display text-2xl">Incoming</h2>
        {incoming.length === 0 ? (
          <div className="mt-3">
            <EmptyState title="No incoming requests" body="When someone wants your time, it lands here." />
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {incoming.map(({ request, senderName }) => (
              <article key={request.id} className="card p-5">
                <p className="font-semibold">{senderName}</p>
                <p className="text-sm text-ink-soft">
                  Offers {skillName(request.skillOfferedId)} · wants {skillName(request.skillRequestedId)} ·{" "}
                  {minutesLabel(request.proposedMinutes)} · {request.status}
                </p>
                <p className="mt-3">{request.message}</p>
                {["pending", "countered"].includes(request.status) ? (
                  <div className="mt-4">
                    <RequestActions id={request.id} canCounter />
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </section>
      <section>
        <h2 className="font-display text-2xl">Sent</h2>
        {outgoing.length === 0 ? (
          <p className="mt-3 text-sm text-ink-soft">You have not sent any requests yet.</p>
        ) : (
          <div className="mt-4 space-y-4">
            {outgoing.map(({ request }) => (
              <article key={request.id} className="card p-5">
                <p className="text-sm text-ink-soft">
                  {skillName(request.skillOfferedId)} for {skillName(request.skillRequestedId)} · {request.status}
                </p>
                <p className="mt-2">{request.message}</p>
                {["pending", "countered"].includes(request.status) ? (
                  <div className="mt-3">
                    <CancelRequestButton id={request.id} />
                    {request.status === "countered" ? <div className="mt-3"><RequestActions id={request.id} /></div> : null}
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
