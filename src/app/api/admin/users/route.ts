import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/http";
import { notify } from "@/lib/notify";

export async function POST(request: Request) {
  const { user, error } = await requireAdmin();
  if (!user) return jsonError(error ?? "Forbidden", error === "Unauthorized" ? 401 : 403);
  const body = await request.json().catch(() => null);
  const userId = Number(body?.userId);
  const status = body?.status === "suspended" ? "suspended" : "active";
  if (!userId) return jsonError("Missing user", 422);
  await db.update(users).set({ status, updatedAt: new Date() }).where(eq(users.id, userId));
  await notify({
    userId,
    type: "account",
    title: status === "suspended" ? "Account suspended" : "Account reactivated",
    body:
      status === "suspended"
        ? "An admin suspended your SkillSwap account."
        : "Your SkillSwap account is active again.",
    link: "/settings",
  });
  return jsonOk({ ok: true });
}
