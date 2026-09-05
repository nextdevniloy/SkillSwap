"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Avatar, Logo } from "@/components/ui";

const NAV = [
  { href: "/dashboard", label: "Home" },
  { href: "/discover", label: "Discover" },
  { href: "/matches", label: "Matches" },
  { href: "/requests", label: "Requests" },
  { href: "/exchanges", label: "Exchanges" },
  { href: "/sessions", label: "Sessions" },
  { href: "/credits", label: "Credits" },
  { href: "/messages", label: "Messages" },
  { href: "/notifications", label: "Alerts" },
  { href: "/skills", label: "Skills" },
  { href: "/settings", label: "Settings" },
];

export function AppShell({
  user,
  unread,
  credits,
  children,
}: {
  user: { name: string; username: string; photoUrl: string | null; role: string };
  unread: number;
  credits: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen grain lg:grid lg:grid-cols-[240px_1fr]">
      <aside className={`border-r border-line bg-card lg:block ${open ? "block" : "hidden"} lg:sticky lg:top-0 lg:h-screen`}>
        <div className="flex h-full flex-col px-5 py-6">
          <Link href="/dashboard" onClick={() => setOpen(false)}>
            <Logo />
          </Link>
          <nav className="mt-8 flex flex-1 flex-col gap-1">
            {NAV.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`rounded-full px-3 py-2 text-sm ${active ? "bg-pine-dark text-paper" : "text-ink-soft hover:bg-paper-2"}`}
                >
                  {item.label}
                  {item.href === "/notifications" && unread > 0 ? (
                    <span className="ml-2 rounded-full bg-ember px-1.5 text-xs text-white">{unread}</span>
                  ) : null}
                </Link>
              );
            })}
            {user.role === "admin" ? (
              <Link
                href="/admin"
                onClick={() => setOpen(false)}
                className={`rounded-full px-3 py-2 text-sm ${pathname.startsWith("/admin") ? "bg-ember text-white" : "text-ink-soft hover:bg-paper-2"}`}
              >
                Admin
              </Link>
            ) : null}
          </nav>
          <div className="rounded-2xl bg-paper-2 p-3">
            <p className="text-xs uppercase tracking-[0.14em] text-ink-soft">Time credits</p>
            <p className="font-display text-2xl">{credits}</p>
          </div>
        </div>
      </aside>
      <div>
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-paper/90 px-4 py-3 backdrop-blur lg:px-8">
          <button className="btn btn-ghost px-3 py-2 lg:hidden" onClick={() => setOpen((v) => !v)}>
            Menu
          </button>
          <div className="hidden text-sm text-ink-soft lg:block">Trade skills, not invoices.</div>
          <Link href={`/u/${user.username}`} className="flex items-center gap-3">
            <Avatar name={user.name} src={user.photoUrl} size={36} />
            <span className="hidden text-sm font-medium sm:block">{user.name}</span>
          </Link>
        </header>
        <div className="px-4 py-6 lg:px-8 lg:py-8">{children}</div>
      </div>
    </div>
  );
}

export function MarketingNav() {
  return (
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
      <Link href="/">
        <Logo />
      </Link>
      <nav className="hidden items-center gap-6 md:flex">
        <a href="#how" className="nav-link">
          How it works
        </a>
        <a href="#matching" className="nav-link">
          Matching
        </a>
        <a href="#credits" className="nav-link">
          Time credits
        </a>
        <a href="#faq" className="nav-link">
          FAQ
        </a>
      </nav>
      <div className="flex min-w-0 items-center gap-2">
        <Link href="/login" className="btn btn-ghost shrink-0 px-4 py-1.5 text-sm">
          Log in
        </Link>
        <Link href="/register" className="btn btn-primary shrink-0 px-4 py-1.5 text-sm">
          Join<span className="hidden sm:inline"> SkillSwap</span>
        </Link>
      </div>
    </header>
  );
}
