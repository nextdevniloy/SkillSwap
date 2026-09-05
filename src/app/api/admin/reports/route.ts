import { eq } from "drizzle-orm";
import { db } from "@/db";
import { reports } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/http";

export async function POST(request: Request) {
  const { user, error } = await requireAdmin();
  if (!user) return jsonError(error ?? "Forbidden", error === "Unauthorized" ? 401 : 403);
  const body = await request.json().catch(() => null);
  const id = Number(body?.id);
  const status = body?.status;
  if (!id || !["open", "reviewing", "resolved", "dismissed"].includes(status)) {
    return jsonError("Invalid report update", 422);
  }
  await db
    .update(reports)
    .set({ status, adminNotes: String(body?.adminNotes ?? ""), updatedAt: new Date() })
    .where(eq(reports.id, id));
  return jsonOk({ ok: true });
}
