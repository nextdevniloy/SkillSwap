import Link from "next/link";
import { LoginForm } from "@/components/forms";
import { DEMO_ACCOUNTS } from "@/lib/constants";

export default function LoginPage() {
  return (
    <div>
      <h1 className="font-display text-4xl">Welcome back</h1>
      <p className="mt-2 text-ink-soft">Sign in to continue an exchange.</p>
      <div className="mt-8">
        <LoginForm />
      </div>
      <p className="mt-4 text-sm">
        <Link href="/forgot-password" className="text-pine">
          Forgot password?
        </Link>
      </p>
      <p className="mt-2 text-sm text-ink-soft">
        New here? <Link href="/register">Create an account</Link>
      </p>
      <div className="mt-8 rounded-2xl bg-paper-2 p-4 text-sm">
        <p className="font-semibold">Demo logins</p>
        <ul className="mt-2 space-y-1 text-ink-soft">
          {DEMO_ACCOUNTS.map((account) => (
            <li key={account.email}>
              {account.label} — {account.email}
            </li>
          ))}
        </ul>
        <p className="mt-2">Password: Password123!</p>
      </div>
    </div>
  );
}
