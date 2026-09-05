import { eq } from "drizzle-orm";
import { db } from "@/db";
import { passwordResetTokens, users } from "@/db/schema";
import { createRawToken, hashToken } from "@/lib/auth";
import { jsonOk, rateLimit } from "@/lib/http";
import { forgotSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = forgotSchema.safeParse(body);
  if (!parsed.success) return jsonOk({ message: "If that email exists, a reset link is ready." });

  const limited = rateLimit(`forgot:${parsed.data.email.toLowerCase()}`, 5);
  if (!limited.ok) return jsonOk({ message: "If that email exists, a reset link is ready." });

  const [user] = await db.select().from(users).where(eq(users.email, parsed.data.email.toLowerCase())).limit(1);
  if (!user) return jsonOk({ message: "If that email exists, a reset link is ready." });

  const token = createRawToken();
  await db.insert(passwordResetTokens).values({
    userId: user.id,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000),
  });
  return jsonOk({
    message: "If that email exists, a reset link is ready.",
    resetUrl: `/reset-password?token=${token}`,
  });
}
