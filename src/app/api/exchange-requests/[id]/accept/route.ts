import { getCurrentUser } from "@/lib/auth";
import { acceptExchangeRequest } from "@/lib/exchanges-service";
import { jsonError, jsonOk } from "@/lib/http";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);
  const id = Number((await context.params).id);
  try {
    const exchange = await acceptExchangeRequest(id, user.id);
    return jsonOk({ exchange });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not accept";
    const status = message === "Forbidden" || message.includes("cannot") ? 403 : 400;
    return jsonError(message, status);
  }
}
