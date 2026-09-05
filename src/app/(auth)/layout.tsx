import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grain grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden lg:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/hero.jpg" alt="" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-pine-dark/70" />
        <div className="absolute bottom-10 left-10 right-10 text-white">
          <p className="font-display text-4xl">Bring a skill. Leave with another.</p>
          <p className="mt-3 max-w-md text-sage">
            Demo accounts use Password123! — alex@skillswap.dev, jordan@skillswap.dev, or admin@skillswap.dev.
          </p>
        </div>
      </div>
      <div className="flex flex-col justify-center px-6 py-12">
        <Link href="/" className="mb-8">
          <Logo />
        </Link>
        <div className="mx-auto w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
