import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, verifyPassword } from "@/lib/auth";
import { jsonError, jsonOk, rateLimit } from "@/lib/http";
import { loginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return jsonError("Enter a valid email and password.", 422);

  const ip = request.headers.get("x-forwarded-for") ?? "local";
  const limited = rateLimit(`login:${ip}:${parsed.data.email.toLowerCase()}`);
  if (!limited.ok) return jsonError("Too many login attempts. Try again later.", 429);

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, parsed.data.email.toLowerCase()))
    .limit(1);
  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
    return jsonError("Invalid email or password.", 401);
  }
  if (user.status !== "active") {
    return jsonError("This account is suspended.", 403);
  }

  await createSession(user.id, Boolean(parsed.data.remember), request.headers.get("user-agent") ?? undefined);
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  return jsonOk({ ok: true, user: { id: user.id, username: user.username, role: user.role } });
}
