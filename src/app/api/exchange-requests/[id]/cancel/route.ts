import { getCurrentUser } from "@/lib/auth";
import { cancelExchangeRequest } from "@/lib/exchanges-service";
import { jsonError, jsonOk } from "@/lib/http";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);
  try {
    await cancelExchangeRequest(Number((await context.params).id), user.id);
    return jsonOk({ ok: true });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Could not cancel", 400);
  }
}
