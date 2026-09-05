"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { TIMEZONES } from "@/lib/constants";

async function postJson(url: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Something went wrong");
  return data;
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-3 text-sm text-red-700">{message}</p>;
}

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setError("");
        setPending(true);
        const form = new FormData(e.currentTarget);
        try {
          await postJson("/api/auth/login", {
            email: form.get("email"),
            password: form.get("password"),
            remember: form.get("remember") === "on",
          });
          window.location.assign("/dashboard");
        } catch (err) {
          setError(err instanceof Error ? err.message : "Login failed");
        } finally {
          setPending(false);
        }
      }}
    >
      <div>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required placeholder="you@studio.dev" />
      </div>
      <div>
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" required />
      </div>
      <label className="flex items-center gap-2 text-sm text-ink">
        <input name="remember" type="checkbox" className="w-auto" />
        Remember me
      </label>
      <button className="btn btn-primary w-full" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <FieldError message={error} />
    </form>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setError("");
        setPending(true);
        const form = new FormData(e.currentTarget);
        try {
          const data = await postJson("/api/auth/register", {
            name: form.get("name"),
            username: form.get("username"),
            email: form.get("email"),
            password: form.get("password"),
          });
          router.push(`/verify-email?token=${data.token ?? ""}`);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Could not register");
        } finally {
          setPending(false);
        }
      }}
    >
      <div>
        <label htmlFor="name">Full name</label>
        <input id="name" name="name" required />
      </div>
      <div>
        <label htmlFor="username">Username</label>
        <input id="username" name="username" required />
      </div>
      <div>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required />
      </div>
      <div>
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" minLength={8} required />
      </div>
      <button className="btn btn-primary w-full" disabled={pending}>
        {pending ? "Creating account…" : "Create account"}
      </button>
      <FieldError message={error} />
    </form>
  );
}

export function ForgotForm() {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setError("");
        const form = new FormData(e.currentTarget);
        try {
          const data = await postJson("/api/auth/forgot-password", { email: form.get("email") });
          setMessage(data.resetUrl ? `Demo reset link: ${data.resetUrl}` : data.message);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Could not send reset");
        }
      }}
    >
      <div>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required />
      </div>
      <button className="btn btn-primary w-full">Send reset link</button>
      {message ? <p className="text-sm text-pine">{message}</p> : null}
      <FieldError message={error} />
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        try {
          await postJson("/api/auth/reset-password", {
            token,
            password: form.get("password"),
          });
          router.push("/login");
        } catch (err) {
          setError(err instanceof Error ? err.message : "Reset failed");
        }
      }}
    >
      <div>
        <label htmlFor="password">New password</label>
        <input id="password" name="password" type="password" minLength={8} required />
      </div>
      <button className="btn btn-primary w-full">Update password</button>
      <FieldError message={error} />
    </form>
  );
}

export function VerifyButton({ token }: { token: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  return (
    <div>
      <button
        className="btn btn-primary"
        onClick={async () => {
          try {
            await postJson("/api/auth/verify-email", { token });
            router.push("/login");
          } catch (err) {
            setError(err instanceof Error ? err.message : "Verification failed");
          }
        }}
      >
        Verify email
      </button>
      <FieldError message={error} />
    </div>
  );
}

export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      className="btn btn-ghost"
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        router.push("/");
        router.refresh();
      }}
    >
      Log out
    </button>
  );
}

export function SkillEditor({
  skills,
}: {
  skills: { id: number; name: string }[];
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  return (
    <form
      className="card grid gap-4 p-5 md:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const el = e.currentTarget;
        const form = new FormData(el);
        try {
          await postJson("/api/user-skills", {
            skillId: Number(form.get("skillId")),
            skillType: form.get("skillType"),
            level: form.get("level"),
            yearsExperience: Number(form.get("yearsExperience") || 0),
            description: form.get("description"),
          });
          el.reset();
          router.refresh();
        } catch (err) {
          setError(err instanceof Error ? err.message : "Could not save skill");
        }
      }}
    >
      <div>
        <label>Skill</label>
        <select name="skillId" required>
          {skills.map((skill) => (
            <option key={skill.id} value={skill.id}>
              {skill.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label>I want to</label>
        <select name="skillType">
          <option value="teach">Teach</option>
          <option value="learn">Learn</option>
        </select>
      </div>
      <div>
        <label>Level</label>
        <select name="level">
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
          <option value="expert">Expert</option>
        </select>
      </div>
      <div>
        <label>Years</label>
        <input name="yearsExperience" type="number" min={0} max={40} defaultValue={1} />
      </div>
      <div className="md:col-span-2">
        <label>Notes</label>
        <textarea name="description" rows={3} />
      </div>
      <div className="md:col-span-2">
        <button className="btn btn-primary">Add skill</button>
        <FieldError message={error} />
      </div>
    </form>
  );
}

export function DeleteSkillButton({ id }: { id: number }) {
  const router = useRouter();
  return (
    <button
      className="text-sm text-ember"
      onClick={async () => {
        if (!confirm("Remove this skill?")) return;
        await fetch(`/api/user-skills?id=${id}`, { method: "DELETE" });
        router.refresh();
      }}
    >
      Remove
    </button>
  );
}

export function RequestForm({
  receiverId,
  teach,
  learn,
}: {
  receiverId: number;
  teach: { id: number; name: string }[];
  learn: { id: number; name: string }[];
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  if (teach.length === 0 || learn.length === 0) {
    return <p className="text-sm text-ink-soft">Add teach and learn skills before sending a request.</p>;
  }
  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setError("");
        setOk("");
        const form = new FormData(e.currentTarget);
        try {
          await postJson("/api/exchange-requests", {
            receiverId,
            skillOfferedId: Number(form.get("skillOfferedId")),
            skillRequestedId: Number(form.get("skillRequestedId")),
            message: form.get("message"),
            proposedMinutes: Number(form.get("proposedMinutes")),
          });
          setOk("Request sent.");
          router.refresh();
        } catch (err) {
          setError(err instanceof Error ? err.message : "Could not send");
        }
      }}
    >
      <div>
        <label>You offer</label>
        <select name="skillOfferedId">
          {teach.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label>You want</label>
        <select name="skillRequestedId">
          {learn.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label>Session length (minutes)</label>
        <input name="proposedMinutes" type="number" min={30} max={240} defaultValue={60} />
      </div>
      <div>
        <label>Message</label>
        <textarea name="message" rows={4} required minLength={10} placeholder="What would a good first session look like?" />
      </div>
      <button className="btn btn-primary">Send request</button>
      {ok ? <p className="text-sm text-pine">{ok}</p> : null}
      <FieldError message={error} />
    </form>
  );
}

export function RequestActions({ id, canCounter }: { id: number; canCounter?: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  async function act(path: string, body?: unknown) {
    try {
      await postJson(path, body ?? {});
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    }
  }
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-primary py-2" onClick={() => act(`/api/exchange-requests/${id}/accept`)}>
          Accept
        </button>
        <button className="btn btn-ghost py-2" onClick={() => act(`/api/exchange-requests/${id}/reject`)}>
          Decline
        </button>
      </div>
      {canCounter ? (
        <form
          className="grid gap-2 md:grid-cols-[1fr_120px_auto]"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            await act(`/api/exchange-requests/${id}/counter`, {
              message: form.get("message"),
              proposedMinutes: Number(form.get("proposedMinutes")),
            });
          }}
        >
          <input name="message" placeholder="Counter message" required />
          <input name="proposedMinutes" type="number" defaultValue={60} />
          <button className="btn btn-dark py-2">Counter</button>
        </form>
      ) : null}
      <FieldError message={error} />
    </div>
  );
}

export function CancelRequestButton({ id }: { id: number }) {
  const router = useRouter();
  return (
    <button
      className="text-sm text-ember"
      onClick={async () => {
        if (!confirm("Cancel this request?")) return;
        await postJson(`/api/exchange-requests/${id}/cancel`, {});
        router.refresh();
      }}
    >
      Cancel
    </button>
  );
}

export function SessionForm({
  exchangeId,
  participants,
  skills,
}: {
  exchangeId: number;
  participants: { id: number; name: string }[];
  skills: { id: number; name: string }[];
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  return (
    <form
      className="card grid gap-3 p-5 md:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        try {
          await postJson("/api/sessions", {
            exchangeId,
            teacherId: Number(form.get("teacherId")),
            learnerId: Number(form.get("learnerId")),
            skillId: Number(form.get("skillId")),
            startsAt: form.get("startsAt"),
            durationMinutes: Number(form.get("durationMinutes")),
            meetingUrl: form.get("meetingUrl"),
            notes: form.get("notes"),
          });
          router.refresh();
        } catch (err) {
          setError(err instanceof Error ? err.message : "Could not schedule");
        }
      }}
    >
      <div>
        <label>Teacher</label>
        <select name="teacherId">
          {participants.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label>Learner</label>
        <select name="learnerId">
          {participants.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label>Skill</label>
        <select name="skillId">
          {skills.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label>Start</label>
        <input name="startsAt" type="datetime-local" required />
      </div>
      <div>
        <label>Duration (min)</label>
        <input name="durationMinutes" type="number" defaultValue={60} min={30} />
      </div>
      <div>
        <label>Meeting URL</label>
        <input name="meetingUrl" placeholder="https://" />
      </div>
      <div className="md:col-span-2">
        <label>Notes</label>
        <textarea name="notes" rows={2} />
      </div>
      <div className="md:col-span-2">
        <button className="btn btn-primary">Schedule session</button>
        <FieldError message={error} />
      </div>
    </form>
  );
}

export function CompleteSessionButton({ id }: { id: number }) {
  const router = useRouter();
  const [error, setError] = useState("");
  return (
    <>
      <button
        className="btn btn-primary py-2"
        onClick={async () => {
          if (!confirm("Mark this session complete and move time credits?")) return;
          try {
            await postJson(`/api/sessions/${id}/complete`, {});
            router.refresh();
          } catch (err) {
            setError(err instanceof Error ? err.message : "Could not complete");
          }
        }}
      >
        Complete
      </button>
      <FieldError message={error} />
    </>
  );
}

export function ReviewForm({ sessionId }: { sessionId: number }) {
  const router = useRouter();
  const [error, setError] = useState("");
  return (
    <form
      className="grid grid-cols-2 gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        try {
          await postJson("/api/reviews", {
            sessionId,
            rating: Number(form.get("rating")),
            communication: Number(form.get("communication")),
            knowledge: Number(form.get("knowledge")),
            reliability: Number(form.get("reliability")),
            punctuality: Number(form.get("punctuality")),
            comment: form.get("comment"),
          });
          router.refresh();
        } catch (err) {
          setError(err instanceof Error ? err.message : "Could not review");
        }
      }}
    >
      {["rating", "communication", "knowledge", "reliability", "punctuality"].map((name) => (
        <div key={name}>
          <label className="capitalize">{name}</label>
          <select name={name} defaultValue="5">
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
      ))}
      <textarea name="comment" required minLength={8} placeholder="What should they keep doing?" className="col-span-2" />
      <button className="btn btn-dark col-span-2 sm:col-span-1 sm:justify-self-start">Submit review</button>
      <div className="col-span-2">
        <FieldError message={error} />
      </div>
    </form>
  );
}

export function MessageForm({ userId }: { userId: number }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  return (
    <form
      className="space-y-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const el = e.currentTarget;
        const data = new FormData(el);
        setError("");
        setPending(true);
        try {
          await postJson("/api/messages", { userId, body: data.get("body") });
          el.reset();
          router.refresh();
        } catch (err) {
          setError(err instanceof Error ? err.message : "Could not send message");
        } finally {
          setPending(false);
        }
      }}
    >
      <div className="flex gap-2">
        <input name="body" required placeholder="Write a message" />
        <button className="btn btn-primary shrink-0 py-2" disabled={pending}>
          {pending ? "Sending…" : "Send"}
        </button>
      </div>
      <FieldError message={error} />
    </form>
  );
}

export function ReportForm({ userId }: { userId: number }) {
  const [ok, setOk] = useState(false);
  const [error, setError] = useState("");
  if (ok) return <p className="text-sm text-pine">Report submitted. Thanks for keeping SkillSwap safe.</p>;
  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        try {
          await postJson("/api/reports", {
            reportedUserId: userId,
            reason: form.get("reason"),
            details: form.get("details"),
          });
          setOk(true);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Could not report");
        }
      }}
    >
      <select name="reason">
        <option value="spam">Spam</option>
        <option value="harassment">Harassment</option>
        <option value="fake_profile">Fake profile</option>
        <option value="scam">Scam</option>
        <option value="inappropriate">Inappropriate behavior</option>
        <option value="other">Other</option>
      </select>
      <textarea name="details" required minLength={8} />
      <button className="btn btn-ghost">Submit report</button>
      <FieldError message={error} />
    </form>
  );
}

export function ProfileForm({
  defaults,
}: {
  defaults: {
    name: string;
    bio: string;
    location: string;
    timezone: string;
    languages: string;
    overallLevel: string;
    photoUrl: string;
    github?: string;
    linkedin?: string;
    website?: string;
    days: string[];
    windows: string[];
    mode: string;
  };
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
  const windows = ["morning", "afternoon", "evening", "night"];
  return (
    <form
      className="card grid gap-4 p-6 md:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        try {
          await postJson("/api/profile", {
            name: form.get("name"),
            bio: form.get("bio"),
            location: form.get("location"),
            timezone: form.get("timezone"),
            languages: String(form.get("languages") || "")
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
            overallLevel: form.get("overallLevel"),
            photoUrl: form.get("photoUrl"),
            socialLinks: {
              github: form.get("github"),
              linkedin: form.get("linkedin"),
              website: form.get("website"),
            },
            availability: {
              days: form.getAll("days"),
              windows: form.getAll("windows"),
              mode: form.get("mode"),
            },
          });
          router.refresh();
        } catch (err) {
          setError(err instanceof Error ? err.message : "Could not save");
        }
      }}
    >
      <div>
        <label>Name</label>
        <input name="name" defaultValue={defaults.name} />
      </div>
      <div>
        <label>Photo URL</label>
        <input name="photoUrl" defaultValue={defaults.photoUrl} />
      </div>
      <div className="md:col-span-2">
        <label>Bio</label>
        <textarea name="bio" rows={4} defaultValue={defaults.bio} />
      </div>
      <div>
        <label>Location</label>
        <input name="location" defaultValue={defaults.location} />
      </div>
      <div>
        <label>Timezone</label>
        <select name="timezone" defaultValue={defaults.timezone}>
          {TIMEZONES.map((tz) => (
            <option key={tz}>{tz}</option>
          ))}
        </select>
      </div>
      <div>
        <label>Languages (comma separated)</label>
        <input name="languages" defaultValue={defaults.languages} />
      </div>
      <div>
        <label>Overall level</label>
        <select name="overallLevel" defaultValue={defaults.overallLevel}>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
          <option value="expert">Expert</option>
        </select>
      </div>
      <div>
        <label>Mode</label>
        <select name="mode" defaultValue={defaults.mode}>
          <option value="online">Online</option>
          <option value="offline">In person</option>
          <option value="hybrid">Hybrid</option>
        </select>
      </div>
      <div className="md:col-span-2">
        <label>Days</label>
        <div className="flex flex-wrap gap-3">
          {days.map((day) => (
            <label key={day} className="flex items-center gap-2 text-sm capitalize text-ink">
              <input type="checkbox" name="days" value={day} defaultChecked={defaults.days.includes(day)} className="w-auto" />
              {day}
            </label>
          ))}
        </div>
      </div>
      <div className="md:col-span-2">
        <label>Windows</label>
        <div className="flex flex-wrap gap-3">
          {windows.map((window) => (
            <label key={window} className="flex items-center gap-2 text-sm capitalize text-ink">
              <input
                type="checkbox"
                name="windows"
                value={window}
                defaultChecked={defaults.windows.includes(window)}
                className="w-auto"
              />
              {window}
            </label>
          ))}
        </div>
      </div>
      <div>
        <label>GitHub</label>
        <input name="github" defaultValue={defaults.github} />
      </div>
      <div>
        <label>LinkedIn</label>
        <input name="linkedin" defaultValue={defaults.linkedin} />
      </div>
      <div className="md:col-span-2">
        <label>Website</label>
        <input name="website" defaultValue={defaults.website} />
      </div>
      <div className="md:col-span-2">
        <button className="btn btn-primary">Save profile</button>
        <FieldError message={error} />
      </div>
    </form>
  );
}

export function AdminUserButton({ id, status }: { id: number; status: string }) {
  const router = useRouter();
  const next = status === "active" ? "suspended" : "active";
  return (
    <button
      className="btn btn-ghost py-1 text-sm"
      onClick={async () => {
        await postJson("/api/admin/users", { userId: id, status: next });
        router.refresh();
      }}
    >
      {next === "suspended" ? "Suspend" : "Activate"}
    </button>
  );
}

export function AdminReportForm({ id }: { id: number }) {
  const router = useRouter();
  return (
    <form
      className="flex gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        await postJson("/api/admin/reports", {
          id,
          status: form.get("status"),
          adminNotes: form.get("adminNotes"),
        });
        router.refresh();
      }}
    >
      <select name="status" defaultValue="reviewing">
        <option value="reviewing">Reviewing</option>
        <option value="resolved">Resolved</option>
        <option value="dismissed">Dismissed</option>
      </select>
      <input name="adminNotes" placeholder="Notes" />
      <button className="btn btn-dark py-2">Update</button>
    </form>
  );
}

export function AdminSkillForm({
  categories,
}: {
  categories: { id: number; name: string }[];
}) {
  const router = useRouter();
  return (
    <form
      className="grid gap-3 md:grid-cols-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const el = e.currentTarget;
        const form = new FormData(el);
        await postJson("/api/admin/skills", {
          name: form.get("name"),
          categoryId: Number(form.get("categoryId")),
          description: form.get("description"),
        });
        el.reset();
        router.refresh();
      }}
    >
      <input name="name" placeholder="Skill name" required />
      <select name="categoryId">
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      <input name="description" placeholder="Description" />
      <button className="btn btn-primary py-2">Add skill</button>
    </form>
  );
}

export function MarkNotificationsRead() {
  const router = useRouter();
  return (
    <button
      className="btn btn-ghost py-2"
      onClick={async () => {
        await fetch("/api/notifications", { method: "POST" });
        router.refresh();
      }}
    >
      Mark all read
    </button>
  );
}
