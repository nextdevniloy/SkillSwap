import Link from "next/link";
import { MarketingNav } from "@/components/shell";
import { Logo } from "@/components/ui";

export const dynamic = "force-dynamic";

const STEPS = [
  {
    n: "01",
    title: "Put your skills on the table",
    body: "List what you can teach with honest levels, then name what you want to learn. No résumés. No rates.",
  },
  {
    n: "02",
    title: "Meet a real match",
    body: "The algorithm scores reciprocal skills, timezones, languages, availability, and reputation — not a random percentage.",
  },
  {
    n: "03",
    title: "Trade hours, keep the ledger",
    body: "Teach for an hour, earn a time credit. Learn for an hour, spend one. Balances never move without a transaction.",
  },
];

const POPULAR = [
  "Laravel",
  "React",
  "UI/UX",
  "Python",
  "Docker",
  "Public Speaking",
  "Figma",
  "Swift",
  "PostgreSQL",
  "Mandarin",
];

const FAQS = [
  {
    q: "Do I have to pay?",
    a: "No. SkillSwap runs on time credits. New members receive a small welcome balance so the first session is possible.",
  },
  {
    q: "What if someone does not show up?",
    a: "Mark the session as a no-show. It lowers their trust score. Repeated no-shows surface on the admin review queue.",
  },
  {
    q: "Can I message anyone?",
    a: "Only people you have an exchange request or active exchange with. The inbox is for working pairs, not cold outreach.",
  },
  {
    q: "How is match score calculated?",
    a: "Reciprocal teach/learn pairs carry the most weight, then skill level, timezone, overlapping availability, language, location, and reputation.",
  },
];

export default function LandingPage() {
  return (
    <div className="grain min-h-screen">
      <MarketingNav />
      <section className="hero-grid mx-auto grid w-full max-w-6xl items-center gap-10 px-5 pb-16 pt-6 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12 lg:pb-20 lg:pt-12">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-ember">A time-credit skill barter</p>
          <h1 className="mt-4 font-display text-[2.1rem] leading-[1.12] text-ink sm:text-5xl sm:leading-[1.05] md:text-6xl">
            Trade Skills. Share Knowledge. Grow Together.
          </h1>
          <p className="mt-5 max-w-xl text-base text-ink-soft sm:text-lg">
            Connect with people who have the skills you need and offer the skills they want. Laravel for React. Figma for
            Docker. Hours, not invoices.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/discover" className="btn btn-primary">
              Find a Skill Partner
            </Link>
            <Link href="/register" className="btn btn-dark">
              Join SkillSwap
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap gap-6 text-sm sm:mt-10 sm:gap-8">
            <div>
              <p className="font-display text-3xl">32</p>
              <p className="text-ink-soft">demo members ready</p>
            </div>
            <div>
              <p className="font-display text-3xl">55</p>
              <p className="text-ink-soft">catalogued skills</p>
            </div>
            <div>
              <p className="font-display text-3xl">1:1</p>
              <p className="text-ink-soft">hour = 1 credit</p>
            </div>
          </div>
        </div>
        <div className="relative">
          <div className="overflow-hidden rounded-[1.5rem] border border-line shadow-[0_40px_80px_-40px_rgba(16,63,52,0.6)] sm:rounded-[2rem]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/hero.jpg"
              alt="Two people exchanging notes over a laptop"
              className="h-60 w-full object-cover sm:h-96 lg:h-[520px]"
            />
          </div>
          <div className="card absolute -bottom-5 left-4 right-4 p-3 sm:-bottom-6 sm:left-6 sm:right-6 sm:p-4 md:left-auto md:right-6 md:w-72">
            <p className="text-[10px] uppercase tracking-[0.16em] text-ink-soft sm:text-xs">Tonight’s match</p>
            <p className="mt-1 font-display text-lg sm:text-xl">Alex ↔ Jordan</p>
            <p className="text-xs text-ink-soft sm:text-sm">Laravel for React · 94% fit · same city</p>
          </div>
        </div>
      </section>

      <section id="how" className="mx-auto max-w-6xl px-5 py-20">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-pine">How it works</p>
        <h2 className="mt-3 font-display text-4xl">Three moves. Then you are in a session.</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {STEPS.map((step) => (
            <article key={step.n} className="card p-6">
              <p className="font-display text-3xl text-ember">{step.n}</p>
              <h3 className="mt-3 font-display text-2xl">{step.title}</h3>
              <p className="mt-2 text-ink-soft">{step.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-pine-dark py-20 text-paper">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 lg:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sage">Why SkillSwap</p>
            <h2 className="mt-3 font-display text-4xl text-white">Built for people who would rather teach than invoice.</h2>
            <ul className="mt-6 space-y-3 text-sage">
              <li>✓ Reciprocal matching, not follower counts</li>
              <li>✓ Time credits with a real ledger</li>
              <li>✓ Trust scores from reviews, cancellations, and no-shows</li>
              <li>✓ Messaging only after a request exists</li>
            </ul>
          </div>
          <div className="overflow-hidden rounded-[1.8rem]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/community.jpg" alt="Community workshop" className="h-52 w-full object-cover sm:h-80" />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="font-display text-4xl">Popular skills this week</h2>
        <div className="mt-6 flex flex-wrap gap-2">
          {POPULAR.map((skill) => (
            <span key={skill} className="chip px-4 py-2 text-sm">
              {skill}
            </span>
          ))}
        </div>
      </section>

      <section id="matching" className="mx-auto max-w-6xl px-5 pb-20">
        <div className="card grid gap-8 p-8 lg:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ember">How matching works</p>
            <h2 className="mt-3 font-display text-4xl">A score you can explain.</h2>
            <p className="mt-3 text-ink-soft">
              If you can teach Laravel and want React, and they can teach React and want Laravel, the skill block alone
              lands in the 40s. Timezone, overlapping evenings, shared English, same city, and a high trust score finish
              the rest. Nothing is random.
            </p>
          </div>
          <ul className="space-y-3 text-sm">
            {[
              ["Skill compatibility", "46 pts"],
              ["Teacher / learner levels", "12 pts"],
              ["Timezone overlap", "10 pts"],
              ["Availability windows", "10 pts"],
              ["Shared languages", "8 pts"],
              ["Location", "6 pts"],
              ["Reputation", "8 pts"],
            ].map(([label, pts]) => (
              <li key={label} className="flex items-center justify-between rounded-2xl bg-paper-2 px-4 py-3">
                <span>{label}</span>
                <span className="font-semibold">{pts}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="credits" className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-20 lg:grid-cols-2">
        <div className="overflow-hidden rounded-[1.8rem] border border-line">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/credits.jpg" alt="Hourglass and notebook" className="h-52 w-full object-cover sm:h-80" />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-pine">Time credit system</p>
          <h2 className="mt-3 font-display text-4xl">1 hour of teaching = 1 time credit.</h2>
          <p className="mt-4 text-ink-soft">
            Completing a session moves credits in a single database transaction: the learner spends, the teacher earns.
            Negative balances are refused. Every movement writes a ledger row you can audit.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20">
        <h2 className="font-display text-4xl">Trust, on purpose</h2>
        <p className="mt-3 max-w-2xl text-ink-soft">
          Trust score is a weighted mix of average rating, completed sessions, cancellation rate, no-shows, review count,
          and successful exchanges. New members start near a neutral 50 — not a fake 100.
        </p>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {[
            {
              quote: "Alex made Laravel policies feel obvious. We broke a tiny app together.",
              name: "Jordan Reyes",
              role: "React teacher, NYC",
            },
            {
              quote: "Priya destroyed my sloppy train/test split without making me feel small.",
              name: "Noah Williams",
              role: "Node engineer, Chicago",
            },
            {
              quote: "The match score actually explained itself. Same evenings, same city, inverse skills.",
              name: "Maya Okonkwo",
              role: "Community, London",
            },
          ].map((item) => (
            <blockquote key={item.name} className="card p-6">
              <p className="font-display text-xl leading-snug">“{item.quote}”</p>
              <footer className="mt-4 text-sm text-ink-soft">
                {item.name}
                <br />
                {item.role}
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-6xl px-5 pb-20">
        <h2 className="font-display text-4xl">Questions, answered</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {FAQS.map((item) => (
            <article key={item.q} className="card p-6">
              <h3 className="font-display text-2xl">{item.q}</h3>
              <p className="mt-2 text-ink-soft">{item.a}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="border-t border-line bg-card">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 md:flex-row md:items-center md:justify-between">
          <Logo />
          <p className="text-sm text-ink-soft">© {new Date().getFullYear()} SkillSwap. Hours in, skills out.</p>
          <div className="flex gap-4 text-sm">
            <Link href="/login">Log in</Link>
            <Link href="/register">Join</Link>
            <Link href="/discover">Discover</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
