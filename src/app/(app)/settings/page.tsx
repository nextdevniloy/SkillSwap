import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { LogoutButton, ProfileForm } from "@/components/forms";
import { requirePageUser } from "@/lib/auth";

export default async function SettingsPage() {
  const user = await requirePageUser();
  const [profile] = await db.select().from(profiles).where(eq(profiles.userId, user.id));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ember">Settings</p>
          <h1 className="font-display text-4xl">Your profile</h1>
        </div>
        <LogoutButton />
      </div>
      {!user.emailVerifiedAt ? (
        <div className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Your email is not verified yet. Check the verification page from registration.
        </div>
      ) : null}
      <ProfileForm
        defaults={{
          name: user.name,
          bio: profile?.bio ?? "",
          location: profile?.location ?? "",
          timezone: profile?.timezone ?? "UTC",
          languages: (profile?.languages ?? []).join(", "),
          overallLevel: profile?.overallLevel ?? "intermediate",
          photoUrl: profile?.photoUrl ?? "",
          github: profile?.socialLinks?.github,
          linkedin: profile?.socialLinks?.linkedin,
          website: profile?.socialLinks?.website,
          days: profile?.availability?.days ?? [],
          windows: profile?.availability?.windows ?? [],
          mode: profile?.availability?.mode ?? "online",
        }}
      />
    </div>
  );
}
