import { db } from "@/db";
import { reports } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/http";
import { reportSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);
  const parsed = reportSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Invalid report", 422);
  if (parsed.data.reportedUserId === user.id) return jsonError("You cannot report yourself.", 400);
  const [row] = await db
    .insert(reports)
    .values({ ...parsed.data, reporterId: user.id })
    .returning();
  return jsonOk({ report: row }, 201);
}
