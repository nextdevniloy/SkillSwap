import { db } from "@/db";
import { skillCategories } from "@/db/schema";
import { requirePageAdmin } from "@/lib/auth";
import { CategoryForm } from "./category-form";

export default async function AdminCategoriesPage() {
  await requirePageAdmin();
  const rows = await db.select().from(skillCategories);

  return (
    <div className="space-y-6">
      <h1 className="font-display text-4xl">Categories</h1>
      <div className="card p-5">
        <CategoryForm />
      </div>
      <ul className="grid gap-3 md:grid-cols-2">
        {rows.map((row) => (
          <li key={row.id} className="card p-4">
            <p className="font-semibold">{row.name}</p>
            <p className="text-sm text-ink-soft">{row.description}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
