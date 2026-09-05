import Link from "next/link";
import { Avatar, EmptyState, MatchRing, SkillChip } from "@/components/ui";
import { requirePageUser } from "@/lib/auth";
import { matchAgainstUser } from "@/lib/queries";

export default async function MatchesPage() {
  const user = await requirePageUser();
  const results = (await matchAgainstUser(user.id)).filter((item) => item.match.score >= 55);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ember">Matches</p>
        <h1 className="font-display text-4xl">People who fit how you work</h1>
        <p className="text-ink-soft">Sorted by the same deterministic score used in Discover.</p>
      </div>
      {results.length === 0 ? (
        <EmptyState title="No strong matches yet" body="Add complementary teach/learn skills to unlock reciprocal pairs." />
      ) : (
        <div className="space-y-4">
          {results.map((item) => (
            <article key={item.row.id} className="card p-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-start">
                <Avatar name={item.row.name} src={item.row.photoUrl} size={64} />
                <div className="flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <Link href={`/u/${item.row.username}`} className="font-display text-2xl">
                        {item.row.name}
                      </Link>
                      <p className="text-sm text-ink-soft">{item.row.location}</p>
                    </div>
                    <MatchRing score={item.match.score} />
                  </div>
                  <ul className="mt-3 space-y-1 text-sm">
                    {item.match.reasons.map((reason) => (
                      <li key={reason.code} className={reason.positive ? "text-pine" : "text-ink-soft"}>
                        {reason.positive ? "✓" : "–"} {reason.label}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {item.person.skills.map((s) => (
                      <SkillChip key={`${s.skillId}-${s.type}`} name={s.skillName} level={s.level} kind={s.type} />
                    ))}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
