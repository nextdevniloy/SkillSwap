import Link from "next/link";
import { and, desc, eq, gte, or } from "drizzle-orm";
import { db } from "@/db";
import {
  exchangeRequests,
  learningSessions,
  notifications,
  profiles,
} from "@/db/schema";
import { Avatar, EmptyState, MatchRing, SkillChip, Stat } from "@/components/ui";
import { getCreditBalance, requirePageUser } from "@/lib/auth";
import { formatCredits } from "@/lib/credits";
import { formatDateTime, profileCompletion } from "@/lib/format";
import { loadUserSkillCards } from "@/lib/services";
import { computeTrustScore } from "@/lib/reputation";

export default async function DashboardPage() {
  const user = await requirePageUser();

  let profile = null;
  let skillCards: any[] = [];
  let balance = 0;
  let pending: any[] = [];
  let upcoming: any[] = [];
  let recent: any[] = [];

  try {
    const [p] = await db.select().from(profiles).where(eq(profiles.userId, user.id));
    profile = p;
    skillCards = await loadUserSkillCards(user.id);
    balance = await getCreditBalance(user.id);

    pending = await db
      .select()
      .from(exchangeRequests)
      .where(and(eq(exchangeRequests.receiverId, user.id), eq(exchangeRequests.status, "pending")));

    upcoming = await db
      .select()
      .from(learningSessions)
      .where(
        and(
          or(eq(learningSessions.teacherId, user.id), eq(learningSessions.learnerId, user.id)),
          eq(learningSessions.status, "scheduled"),
          gte(learningSessions.startsAt, new Date())
        )
      )
      .orderBy(learningSessions.startsAt)
      .limit(4);

    recent = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, user.id))
      .orderBy(desc(notifications.createdAt))
      .limit(5);
  } catch (err) {
    console.error("Dashboard DB fetch error:", err);
  }

  const teach = skillCards.filter((s) => s.skillType === "teach");
  const learn = skillCards.filter((s) => s.skillType === "learn");
  const matches: any[] = [];

  const completion = profileCompletion({
    bio: profile?.bio,
    photoUrl: profile?.photoUrl,
    location: profile?.location,
    timezone: profile?.timezone,
    languages: profile?.languages ?? [],
    teachCount: teach.length,
    learnCount: learn.length,
    availabilityDays: profile?.availability?.days.length ?? 0,
  });

  const trust = computeTrustScore({
    averageRating: profile?.averageRating ?? 0,
    reviewCount: profile?.reviewCount ?? 0,
    completedSessions: profile?.completedSessions ?? 0,
    cancelledSessions: profile?.cancelledSessions ?? 0,
    noShowSessions: profile?.noShowSessions ?? 0,
    successfulExchanges: profile?.successfulExchanges ?? 0,
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ember">Dashboard</p>
          <h1 className="font-display text-4xl">Good to see you, {user.name.split(" ")[0]}.</h1>
          <p className="mt-1 text-ink-soft">Keep the ledger honest and the calendar full.</p>
        </div>
        <Link href="/discover" className="btn btn-primary">
          Find a partner
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Stat label="Profile" value={`${completion}%`} hint="Complete profile to rank higher" />
        <Stat label="Time credits" value={formatCredits(balance)} hint="1 hour taught = 1.00 TC" />
        <Stat label="Trust score" value={`${Math.round(profile?.trustScore ?? 50)}`} hint="Not a random number" />
        <Stat label="Sessions done" value={`${profile?.completedSessions ?? 0}`} hint={`${profile?.reviewCount ?? 0} reviews`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl">Recommended matches</h2>
            <Link href="/matches" className="text-sm text-pine">
              View all
            </Link>
          </div>
          <EmptyState title="No matches yet" body="Add skills you can teach and skills you want to learn." />
        </section>

        <section className="space-y-6">
          <div className="card p-6">
            <h2 className="font-display text-2xl">Trust</h2>
            <p className="mt-2 font-display text-4xl">{trust.total}</p>
            <ul className="mt-3 space-y-1 text-sm text-ink-soft">
              {trust.explanation.map((line) => (
                <li key={line}>• {line}</li>
              ))}
            </ul>
          </div>
          <div className="card p-6">
            <h2 className="font-display text-2xl">Learning goals</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {learn.length === 0 ? (
                <p className="text-sm text-ink-soft">Add skills you want to learn.</p>
              ) : (
                learn.map((s) => <SkillChip key={s.id} name={s.skillName} level={s.level} kind="learn" />)
              )}
            </div>
            <div className="mt-4">
              <p className="text-xs uppercase tracking-[0.14em] text-ink-soft">You teach</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {teach.map((s) => (
                  <SkillChip key={s.id} name={s.skillName} level={s.level} kind="teach" />
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <h2 className="font-display text-2xl">Pending requests</h2>
          {pending.length === 0 ? (
            <p className="mt-3 text-sm text-ink-soft">Nothing waiting on you.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {pending.map((req) => (
                <li key={req.id} className="flex items-center justify-between rounded-xl bg-paper-2 px-3 py-2 text-sm">
                  Request #{req.id}
                  <Link href="/requests" className="text-pine">
                    Review
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card p-6">
          <h2 className="font-display text-2xl">Upcoming sessions</h2>
          {upcoming.length === 0 ? (
            <p className="mt-3 text-sm text-ink-soft">No sessions on the calendar.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {upcoming.map((session) => (
                <li key={session.id} className="rounded-xl bg-paper-2 px-3 py-2">
                  {formatDateTime(session.startsAt)} · {session.durationMinutes} min
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card p-6">
        <h2 className="font-display text-2xl">Recent activity</h2>
        {recent.length === 0 ? (
          <p className="mt-3 text-sm text-ink-soft">Quiet so far.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {recent.map((item) => (
              <li key={item.id} className="flex justify-between gap-4 text-sm">
                <span>{item.title}</span>
                <span className="text-ink-soft">{item.body}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
