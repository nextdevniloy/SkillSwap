import type { ReactNode } from "react";
import { and, count, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { AppShell } from "@/components/shell";
import { formatCredits } from "@/lib/credits";
import { getCreditBalance, requirePageUser } from "@/lib/auth";
import { maybeSendSessionReminders } from "@/lib/services";

export async function AppFrame({ children }: { children: ReactNode }) {
  const user = await requirePageUser();
  await maybeSendSessionReminders();
  const balance = await getCreditBalance(user.id);
  const [unread] = await db
    .select({ value: count() })
    .from(notifications)
    .where(and(eq(notifications.userId, user.id), isNull(notifications.readAt)));

  return (
    <AppShell
      user={{ name: user.name, username: user.username, photoUrl: user.photoUrl, role: user.role }}
      unread={Number(unread?.value ?? 0)}
      credits={formatCredits(balance)}
    >
      {children}
    </AppShell>
  );
}
