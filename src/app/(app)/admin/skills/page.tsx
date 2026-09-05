import { eq } from "drizzle-orm";
import { db } from "@/db";
import { skillCategories, skills } from "@/db/schema";
import { AdminSkillForm } from "@/components/forms";
import { requirePageAdmin } from "@/lib/auth";

export default async function AdminSkillsPage() {
  await requirePageAdmin();
  const rows = await db
    .select({ skill: skills, category: skillCategories.name })
    .from(skills)
    .innerJoin(skillCategories, eq(skills.categoryId, skillCategories.id));
  const categories = await db.select().from(skillCategories);

  return (
    <div className="space-y-6">
      <h1 className="font-display text-4xl">Skill catalog</h1>
      <div className="card p-5">
        <AdminSkillForm categories={categories.map((c) => ({ id: c.id, name: c.name }))} />
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-paper-2 text-xs uppercase tracking-[0.12em] text-ink-soft">
            <tr>
              <th className="px-4 py-3">Skill</th>
              <th>Category</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ skill, category }) => (
              <tr key={skill.id} className="border-t border-line">
                <td className="px-4 py-3">
                  {skill.name}
                  <div className="text-xs text-ink-soft">{skill.description}</div>
                </td>
                <td>{category}</td>
                <td>{skill.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
