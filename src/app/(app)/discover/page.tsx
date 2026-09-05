import Link from "next/link";
import { db } from "@/db";
import { skillCategories, skills } from "@/db/schema";
import { Avatar, EmptyState, MatchRing, SkillChip, Stars } from "@/components/ui";
import { requirePageUser } from "@/lib/auth";
import { matchAgainstUser } from "@/lib/queries";

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requirePageUser();
  const params = await searchParams;
  const read = (key: string) => {
    const value = params[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const filters = {
    q: read("q"),
    skillId: Number(read("skillId") || 0) || undefined,
    categoryId: Number(read("categoryId") || 0) || undefined,
    level: read("level"),
    location: read("location"),
    language: read("language"),
    mode: read("mode"),
    minRating: Number(read("minRating") || 0) || undefined,
    minMatch: Number(read("minMatch") || 0) || undefined,
  };
  const results = await matchAgainstUser(user.id, filters);
  const allSkills = await db.select().from(skills);
  const categories = await db.select().from(skillCategories);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ember">Discover</p>
        <h1 className="font-display text-4xl">Find a skill partner</h1>
      </div>
      <form className="card grid grid-cols-2 gap-3 p-4 sm:p-5 md:grid-cols-4">
        <input name="q" placeholder="Search name or skill" defaultValue={filters.q} className="col-span-2" />
        <select name="skillId" defaultValue={filters.skillId ?? ""}>
          <option value="">Any skill</option>
          {allSkills.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select name="categoryId" defaultValue={filters.categoryId ?? ""}>
          <option value="">Any category</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select name="level" defaultValue={filters.level ?? ""}>
          <option value="">Any level</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
          <option value="expert">Expert</option>
        </select>
        <input name="location" placeholder="Location" defaultValue={filters.location} />
        <input name="language" placeholder="Language" defaultValue={filters.language} />
        <select name="mode" defaultValue={filters.mode ?? ""}>
          <option value="">Online or in person</option>
          <option value="online">Online</option>
          <option value="offline">In person</option>
          <option value="hybrid">Hybrid</option>
        </select>
        <select name="minRating" defaultValue={filters.minRating ?? ""}>
          <option value="">Any rating</option>
          <option value="3">3+</option>
          <option value="4">4+</option>
          <option value="4.5">4.5+</option>
        </select>
        <select name="minMatch" defaultValue={filters.minMatch ?? ""}>
          <option value="">Any match score</option>
          <option value="50">50%+</option>
          <option value="70">70%+</option>
          <option value="85">85%+</option>
        </select>
        <button className="btn btn-dark col-span-2 md:col-span-4">Filter</button>
      </form>

      {results.length === 0 ? (
        <EmptyState title="No partners match those filters" body="Loosen the score or try another skill." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {results.map((item) => (
            <Link key={item.row.id} href={`/u/${item.row.username}`} className="card p-5">
              <div className="flex items-start gap-4">
                <Avatar name={item.row.name} src={item.row.photoUrl} size={56} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{item.row.name}</p>
                      <p className="truncate text-sm text-ink-soft">{item.row.location}</p>
                    </div>
                    <MatchRing score={item.match.score} />
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm text-ink-soft">{item.row.bio}</p>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {item.person.skills
                      .filter((s) => s.type === "teach")
                      .slice(0, 3)
                      .map((s) => (
                        <SkillChip key={`t${s.skillId}`} name={s.skillName} kind="teach" />
                      ))}
                    {item.person.skills
                      .filter((s) => s.type === "learn")
                      .slice(0, 3)
                      .map((s) => (
                        <SkillChip key={`l${s.skillId}`} name={s.skillName} kind="learn" />
                      ))}
                  </div>
                  <p className="mt-3 flex items-center gap-3 text-sm">
                    <Stars value={item.row.averageRating ?? 0} />
                    <span>Trust {Math.round(item.row.trustScore ?? 50)}</span>
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
