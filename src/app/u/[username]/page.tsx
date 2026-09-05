import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles, reviews, users } from "@/db/schema";
import { ReportForm, RequestForm } from "@/components/forms";
import { MarketingNav } from "@/components/shell";
import { Avatar, MatchRing, SkillChip, Stars } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { computeMatchScore } from "@/lib/matching";
import { getMatchPerson } from "@/lib/queries";
import { computeTrustScore } from "@/lib/reputation";
import { loadUserSkillCards } from "@/lib/services";

export const dynamic = "force-dynamic";

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const [person] = await db.select().from(users).where(eq(users.username, username)).limit(1);
  if (!person || person.status === "suspended") notFound();
  const [profile] = await db.select().from(profiles).where(eq(profiles.userId, person.id));
  const skillCards = await loadUserSkillCards(person.id);
  const teach = skillCards.filter((s) => s.skillType === "teach");
  const learn = skillCards.filter((s) => s.skillType === "learn");
  const reviewRows = await db.select().from(reviews).where(eq(reviews.revieweeId, person.id));
  const viewer = await getCurrentUser();
  let match = null;
  let viewerTeach: { id: number; name: string }[] = [];
  if (viewer && viewer.id !== person.id) {
    const self = await getMatchPerson(viewer.id);
    const other = await getMatchPerson(person.id);
    if (self && other) match = computeMatchScore(self, other);
    const mine = await loadUserSkillCards(viewer.id);
    viewerTeach = mine.filter((s) => s.skillType === "teach").map((s) => ({ id: s.skillId, name: s.skillName }));
  }
  const trust = computeTrustScore({
    averageRating: profile?.averageRating ?? 0,
    reviewCount: profile?.reviewCount ?? 0,
    completedSessions: profile?.completedSessions ?? 0,
    cancelledSessions: profile?.cancelledSessions ?? 0,
    noShowSessions: profile?.noShowSessions ?? 0,
    successfulExchanges: profile?.successfulExchanges ?? 0,
  });

  return (
    <div className="grain min-h-screen">
      {viewer ? (
        <div className="border-b border-line bg-card px-5 py-3 text-sm">
          <Link href="/dashboard" className="text-pine">
            ← Back to app
          </Link>
        </div>
      ) : (
        <MarketingNav />
      )}
      <main className="mx-auto grid max-w-5xl gap-8 px-5 py-10 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="card p-6">
          <div className="flex flex-wrap items-start gap-4 sm:flex-nowrap">
            <Avatar name={person.name} src={profile?.photoUrl} size={72} />
            <div className="min-w-0">
              <h1 className="font-display text-3xl sm:text-4xl">{person.name}</h1>
              <p className="text-ink-soft">@{person.username}</p>
              <p className="mt-1 text-sm">
                {profile?.location} · {profile?.timezone}
              </p>
              <p className="mt-2 flex items-center gap-3 text-sm">
                <Stars value={profile?.averageRating ?? 0} />
                Trust {Math.round(profile?.trustScore ?? 50)} · {profile?.completedSessions ?? 0} sessions
              </p>
            </div>
          </div>
          <p className="mt-6 text-lg leading-relaxed">{profile?.bio}</p>
          <p className="mt-4 text-sm text-ink-soft">Languages: {(profile?.languages ?? []).join(", ") || "—"}</p>
          <p className="mt-1 text-sm text-ink-soft">
            Availability: {(profile?.availability?.days ?? []).join(", ")} · {(profile?.availability?.windows ?? []).join(", ")} ·{" "}
            {profile?.availability?.mode}
          </p>
          <div className="mt-6">
            <h2 className="font-display text-2xl">Can teach</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {teach.map((s) => (
                <SkillChip key={s.id} name={s.skillName} level={s.level} kind="teach" />
              ))}
            </div>
            <h2 className="mt-6 font-display text-2xl">Wants to learn</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {learn.map((s) => (
                <SkillChip key={s.id} name={s.skillName} level={s.level} kind="learn" />
              ))}
            </div>
          </div>
          <div className="mt-8">
            <h2 className="font-display text-2xl">Trust score explained</h2>
            <p className="mt-2 font-display text-4xl">{trust.total}</p>
            <ul className="mt-3 space-y-1 text-sm text-ink-soft">
              <li>Ratings {trust.rating} · Volume {trust.volume} · Reliability {trust.reliability}</li>
              <li>Punctuality {trust.punctuality} · Reviews {trust.reviews} · Exchanges {trust.exchanges}</li>
              {trust.explanation.map((line) => (
                <li key={line}>• {line}</li>
              ))}
            </ul>
          </div>
          <div className="mt-8 space-y-3">
            <h2 className="font-display text-2xl">Reviews</h2>
            {reviewRows.length === 0 ? (
              <p className="text-sm text-ink-soft">No reviews yet.</p>
            ) : (
              reviewRows.map((review) => (
                <blockquote key={review.id} className="rounded-2xl bg-paper-2 p-4">
                  <Stars value={review.rating} />
                  <p className="mt-2">{review.comment}</p>
                </blockquote>
              ))
            )}
          </div>
        </section>
        <aside className="space-y-6">
          {match ? (
            <div className="card p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl">Match score</h2>
                <MatchRing score={match.score} />
              </div>
              <ul className="mt-4 space-y-1 text-sm">
                {match.reasons.map((reason) => (
                  <li key={reason.code} className={reason.positive ? "text-pine" : "text-ink-soft"}>
                    {reason.positive ? "✓" : "–"} {reason.label}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {viewer && viewer.id !== person.id ? (
            <div id="request" className="card scroll-mt-24 p-5">
              <h2 className="font-display text-2xl">Send a request</h2>
              <div className="mt-4">
                <RequestForm
                  receiverId={person.id}
                  teach={viewerTeach}
                  learn={teach.map((s) => ({ id: s.skillId, name: s.skillName }))}
                />
              </div>
            </div>
          ) : null}
          {!viewer ? (
            <div className="card p-5">
              <p>Log in to send an exchange request.</p>
              <Link href="/login" className="btn btn-primary mt-4">
                Log in
              </Link>
            </div>
          ) : null}
          {viewer && viewer.id !== person.id ? (
            <div className="card p-5">
              <h2 className="font-display text-2xl">Report</h2>
              <div className="mt-3">
                <ReportForm userId={person.id} />
              </div>
            </div>
          ) : null}
        </aside>
      </main>
    </div>
  );
}
