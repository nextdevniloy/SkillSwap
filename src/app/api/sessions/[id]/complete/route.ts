import { InsufficientCreditsError } from "@/lib/credits";
import { getCurrentUser } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/http";
import { completeLearningSession } from "@/lib/services";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);
  try {
    const session = await completeLearningSession(Number((await context.params).id), user.id);
    return jsonOk({ session });
  } catch (error) {
    if (error instanceof InsufficientCreditsError) {
      return jsonError(error.message, 400);
    }
    const message = error instanceof Error ? error.message : "Could not complete session";
    return jsonError(message, message === "Forbidden" ? 403 : 400);
  }
}
