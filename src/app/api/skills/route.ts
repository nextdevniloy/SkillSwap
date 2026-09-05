import { eq } from "drizzle-orm";
import { db } from "@/db";
import { skillCategories, skills } from "@/db/schema";
import { jsonOk } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  const rows = await db
    .select({
      id: skills.id,
      name: skills.name,
      slug: skills.slug,
      description: skills.description,
      status: skills.status,
      categoryId: skills.categoryId,
      category: skillCategories.name,
    })
    .from(skills)
    .innerJoin(skillCategories, eq(skills.categoryId, skillCategories.id))
    .where(eq(skills.status, "active"));
  const categories = await db.select().from(skillCategories);
  return jsonOk({ skills: rows, categories });
}
