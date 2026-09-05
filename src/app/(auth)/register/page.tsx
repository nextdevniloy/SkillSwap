import Link from "next/link";
import { RegisterForm } from "@/components/forms";

export default function RegisterPage() {
  return (
    <div>
      <h1 className="font-display text-4xl">Join SkillSwap</h1>
      <p className="mt-2 text-ink-soft">You will start with 3.00 time credits and a verification step.</p>
      <div className="mt-8">
        <RegisterForm />
      </div>
      <p className="mt-4 text-sm text-ink-soft">
        Already a member? <Link href="/login">Log in</Link>
      </p>
    </div>
  );
}
