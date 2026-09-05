import { db } from "@/db";
import { skillCategories, skills } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/http";
import { slugify } from "@/lib/http";
import { skillAdminSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const { user, error } = await requireAdmin();
  if (!user) return jsonError(error ?? "Forbidden", error === "Unauthorized" ? 401 : 403);
  const parsed = skillAdminSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Invalid skill", 422);
  const [row] = await db
    .insert(skills)
    .values({
      name: parsed.data.name,
      slug: slugify(parsed.data.name),
      categoryId: parsed.data.categoryId,
      description: parsed.data.description,
      status: parsed.data.status ?? "active",
    })
    .returning();
  return jsonOk({ skill: row }, 201);
}

export async function GET() {
  const { user, error } = await requireAdmin();
  if (!user) return jsonError(error ?? "Forbidden", error === "Unauthorized" ? 401 : 403);
  const categories = await db.select().from(skillCategories);
  const rows = await db.select().from(skills);
  return jsonOk({ skills: rows, categories });
}
