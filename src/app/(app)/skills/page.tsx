import { eq } from "drizzle-orm";
import { db } from "@/db";
import { skills } from "@/db/schema";
import { DeleteSkillButton, SkillEditor } from "@/components/forms";
import { EmptyState, SkillChip } from "@/components/ui";
import { requirePageUser } from "@/lib/auth";
import { loadUserSkillCards } from "@/lib/services";

export default async function SkillsPage() {
  const user = await requirePageUser();
  const mine = await loadUserSkillCards(user.id);
  const catalog = await db.select().from(skills).where(eq(skills.status, "active"));
  const teach = mine.filter((s) => s.skillType === "teach");
  const learn = mine.filter((s) => s.skillType === "learn");

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ember">Skills</p>
        <h1 className="font-display text-4xl">What you offer, what you want</h1>
      </div>
      <SkillEditor skills={catalog.map((s) => ({ id: s.id, name: s.name }))} />
      <div className="grid gap-6 md:grid-cols-2">
        <section className="card p-6">
          <h2 className="font-display text-2xl">I can teach</h2>
          {teach.length === 0 ? (
            <EmptyState title="No teaching skills" body="Add at least one skill you can teach." />
          ) : (
            <ul className="mt-4 space-y-3">
              {teach.map((s) => (
                <li key={s.id} className="flex items-start justify-between gap-3">
                  <div>
                    <SkillChip name={s.skillName} level={s.level} kind="teach" />
                    <p className="mt-1 text-sm text-ink-soft">
                      {s.yearsExperience} years · {s.description}
                    </p>
                  </div>
                  <DeleteSkillButton id={s.id} />
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card p-6">
          <h2 className="font-display text-2xl">I want to learn</h2>
          {learn.length === 0 ? (
            <EmptyState title="No learning goals" body="Add skills you want from the community." />
          ) : (
            <ul className="mt-4 space-y-3">
              {learn.map((s) => (
                <li key={s.id} className="flex items-start justify-between gap-3">
                  <div>
                    <SkillChip name={s.skillName} level={s.level} kind="learn" />
                    <p className="mt-1 text-sm text-ink-soft">{s.description}</p>
                  </div>
                  <DeleteSkillButton id={s.id} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
