import { getCurrentUser } from "@/lib/auth";
import { counterExchangeRequest } from "@/lib/exchanges-service";
import { jsonError, jsonOk } from "@/lib/http";
import { counterSchema } from "@/lib/validation";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);
  const parsed = counterSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Invalid counter proposal", 422);
  try {
    const row = await counterExchangeRequest(Number((await context.params).id), user.id, parsed.data);
    return jsonOk({ request: row });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Could not counter", 400);
  }
}
