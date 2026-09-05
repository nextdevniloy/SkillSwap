import Link from "next/link";
import { ForgotForm } from "@/components/forms";

export default function ForgotPage() {
  return (
    <div>
      <h1 className="font-display text-4xl">Reset your password</h1>
      <p className="mt-2 text-ink-soft">We will generate a reset link. In this demo, it appears on the page.</p>
      <div className="mt-8">
        <ForgotForm />
      </div>
      <Link href="/login" className="mt-4 inline-block text-sm text-pine">
        Back to login
      </Link>
    </div>
  );
}
