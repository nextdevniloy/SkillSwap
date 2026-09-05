import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  authSessions,
  profiles,
  timeCreditAccounts,
  users,
  type UserRole,
  type UserStatus,
} from "@/db/schema";

export const SESSION_COOKIE = "ss_session";
export const DEMO_PASSWORD = "Password123!";

export type SessionUser = {
  id: number;
  name: string;
  username: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  emailVerifiedAt: Date | null;
  photoUrl: string | null;
  trustScore: number;
  averageRating: number;
};

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export function createRawToken() {
  return randomBytes(32).toString("hex");
}

export async function createSession(userId: number, remember: boolean, userAgent?: string) {
  const token = createRawToken();
  const days = remember ? 30 : 7;
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  await db.insert(authSessions).values({
    userId,
    tokenHash: hashToken(token),
    expiresAt,
    remember,
    userAgent: userAgent?.slice(0, 300) ?? null,
  });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
    expires: expiresAt,
  });
  return token;
}

export async function destroySession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.delete(authSessions).where(eq(authSessions.tokenHash, hashToken(token)));
  }
  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(0),
  });
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const rows = await db
      .select({
        sessionExpires: authSessions.expiresAt,
        id: users.id,
        name: users.name,
        username: users.username,
        email: users.email,
        role: users.role,
        status: users.status,
        emailVerifiedAt: users.emailVerifiedAt,
      })
      .from(authSessions)
      .innerJoin(users, eq(authSessions.userId, users.id))
      .where(eq(authSessions.tokenHash, hashToken(token)))
      .limit(1);

    const row = rows[0];
    if (!row) return null;
    if (row.sessionExpires.getTime() < Date.now()) {
      await destroySession();
      return null;
    }
    if (row.status !== "active") return null;

    // Fetch profile safely without breaking session
    let photoUrl = null;
    let trustScore = 50;
    let averageRating = 0;

    try {
      const [profile] = await db
        .select()
        .from(profiles)
        .where(eq(profiles.userId, row.id))
        .limit(1);

      if (profile) {
        photoUrl = profile.photoUrl;
        trustScore = profile.trustScore ?? 50;
        averageRating = profile.averageRating ?? 0;
      }
    } catch (e) {
      console.error("Failed to load profile in getCurrentUser", e);
    }

    return {
      id: row.id,
      name: row.name,
      username: row.username,
      email: row.email,
      role: row.role,
      status: row.status,
      emailVerifiedAt: row.emailVerifiedAt,
      photoUrl,
      trustScore,
      averageRating,
    };
  } catch (error) {
    console.error("getCurrentUser error:", error);
    return null;
  }
}


export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    return { user: null as SessionUser | null, error: "Unauthorized" as const };
  }
  return { user, error: null };
}

export async function requireAdmin() {
  const { user, error } = await requireUser();
  if (error || !user) return { user: null, error: "Unauthorized" as const };
  if (user.role !== "admin") return { user: null, error: "Forbidden" as const };
  return { user, error: null };
}

export async function getCreditBalance(userId: number) {
  const [account] = await db
    .select()
    .from(timeCreditAccounts)
    .where(eq(timeCreditAccounts.userId, userId))
    .limit(1);
  return account?.balanceHundredths ?? 0;
}

export async function requirePageUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requirePageAdmin() {
  const user = await requirePageUser();
  if (user.role !== "admin") redirect("/dashboard");
  return user;
}
