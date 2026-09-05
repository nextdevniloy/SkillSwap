import { eq, or } from "drizzle-orm";
import { db } from "@/db";
import {
  emailVerificationTokens,
  profiles,
  timeCreditAccounts,
  timeCreditTransactions,
  users,
} from "@/db/schema";
import { createRawToken, hashPassword, hashToken } from "@/lib/auth";
import { SIGNUP_BONUS_HUNDREDTHS } from "@/lib/credits";
import { jsonError, jsonOk } from "@/lib/http";
import { notify } from "@/lib/notify";
import { registerSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid input", 422);

  const username = parsed.data.username.toLowerCase();
  const email = parsed.data.email.toLowerCase();
  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(or(eq(users.email, email), eq(users.username, username)))
    .limit(1);
  if (existing) return jsonError("Email or username is already in use.", 409);

  const passwordHash = await hashPassword(parsed.data.password);
  const [user] = await db
    .insert(users)
    .values({
      name: parsed.data.name,
      username,
      email,
      passwordHash,
    })
    .returning();

  await db.insert(profiles).values({ userId: user.id });
  const [account] = await db
    .insert(timeCreditAccounts)
    .values({ userId: user.id, balanceHundredths: SIGNUP_BONUS_HUNDREDTHS })
    .returning();
  await db.insert(timeCreditTransactions).values({
    accountId: account.id,
    userId: user.id,
    direction: "signup",
    amountHundredths: SIGNUP_BONUS_HUNDREDTHS,
    balanceAfter: SIGNUP_BONUS_HUNDREDTHS,
    description: "Welcome bonus — 3.00 time credits",
  });

  const token = createRawToken();
  await db.insert(emailVerificationTokens).values({
    userId: user.id,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
  });
  await notify({
    userId: user.id,
    type: "account",
    title: "Welcome to SkillSwap",
    body: "Add skills you can teach and skills you want to learn to start matching.",
    link: "/skills",
  });

  return jsonOk({ ok: true, token, verifyUrl: `/verify-email?token=${token}` }, 201);
}
