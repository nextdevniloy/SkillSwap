import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { exchanges, learningSessions, reviews, skills, users } from "@/db/schema";
import { CompleteSessionButton, ReviewForm, SessionForm } from "@/components/forms";
import { requirePageUser } from "@/lib/auth";
import { formatDateTime, minutesLabel, titleCase } from "@/lib/format";

export default async function ExchangeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requirePageUser();
  const id = Number((await params).id);
  const [exchange] = await db.select().from(exchanges).where(eq(exchanges.id, id)).limit(1);
  if (!exchange || (exchange.userAId !== user.id && exchange.userBId !== user.id)) notFound();

  const people = await db
    .select({ id: users.id, name: users.name, username: users.username })
    .from(users);
  const skillRows = await db.select().from(skills);
  const sessions = await db.select().from(learningSessions).where(eq(learningSessions.exchangeId, exchange.id));
  const reviewRows = await db.select().from(reviews);
  const nameOf = (uid: number) => people.find((p) => p.id === uid)?.name ?? "Member";
  const skillOf = (sid: number) => skillRows.find((s) => s.id === sid)?.name ?? "Skill";
  const participants = [
    { id: exchange.userAId, name: nameOf(exchange.userAId) },
    { id: exchange.userBId, name: nameOf(exchange.userBId) },
  ];
  const exchangeSkills = [
    { id: exchange.skillAToBId, name: skillOf(exchange.skillAToBId) },
    { id: exchange.skillBToAId, name: skillOf(exchange.skillBToAId) },
  ];
  const other = exchange.userAId === user.id ? exchange.userBId : exchange.userAId;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ember">Exchange</p>
        <h1 className="font-display text-4xl">
          You and {nameOf(other)}
        </h1>
        <p className="text-ink-soft">
          {skillOf(exchange.skillAToBId)} ↔ {skillOf(exchange.skillBToAId)} · {titleCase(exchange.status)} ·{" "}
          {minutesLabel(exchange.completedMinutes)} / {minutesLabel(exchange.plannedMinutes)}
        </p>
        <Link href={`/messages`} className="mt-3 inline-block text-sm text-pine">
          Open conversation
        </Link>
      </div>

      <section>
        <h2 className="font-display text-2xl">Schedule a session</h2>
        <div className="mt-4">
          <SessionForm exchangeId={exchange.id} participants={participants} skills={exchangeSkills} />
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl">Sessions</h2>
        {sessions.length === 0 ? (
          <p className="text-sm text-ink-soft">None scheduled yet.</p>
        ) : (
          sessions.map((session) => {
            const mine = reviewRows.find((r) => r.sessionId === session.id && r.reviewerId === user.id);
            return (
              <article key={session.id} className="card p-5">
                <p className="font-semibold">
                  {skillOf(session.skillId)} · {nameOf(session.teacherId)} teaching {nameOf(session.learnerId)}
                </p>
                <p className="text-sm text-ink-soft">
                  {formatDateTime(session.startsAt)} · {session.durationMinutes} min · {titleCase(session.status)}
                </p>
                {session.meetingUrl ? (
                  <a className="text-sm text-pine" href={session.meetingUrl}>
                    Join meeting
                  </a>
                ) : null}
                {session.notes ? <p className="mt-2 text-sm">{session.notes}</p> : null}
                {session.status !== "completed" && session.status !== "cancelled" ? (
                  <div className="mt-4">
                    <CompleteSessionButton id={session.id} />
                  </div>
                ) : null}
                {session.status === "completed" && !mine ? (
                  <div className="mt-4">
                    <h3 className="font-semibold">Leave a review</h3>
                    <ReviewForm sessionId={session.id} />
                  </div>
                ) : null}
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
