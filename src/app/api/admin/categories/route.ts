import { db } from "@/db";
import { skillCategories } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { jsonError, jsonOk, slugify } from "@/lib/http";

export async function POST(request: Request) {
  const { user, error } = await requireAdmin();
  if (!user) return jsonError(error ?? "Forbidden", error === "Unauthorized" ? 401 : 403);
  const body = await request.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  if (name.length < 2) return jsonError("Name required", 422);
  const [row] = await db
    .insert(skillCategories)
    .values({
      name,
      slug: slugify(name),
      description: String(body?.description ?? ""),
    })
    .returning();
  return jsonOk({ category: row }, 201);
}
