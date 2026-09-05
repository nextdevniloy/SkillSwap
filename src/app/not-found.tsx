import Link from "next/link";
import { Logo } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center px-6">
      <div className="card max-w-md p-10 text-center">
        <Logo />
        <h1 className="mt-6 font-display text-4xl">That page wandered off</h1>
        <p className="mt-2 text-ink-soft">The skill, member, or exchange you wanted is not here.</p>
        <Link href="/" className="btn btn-primary mt-6">
          Back home
        </Link>
      </div>
    </div>
  );
}
