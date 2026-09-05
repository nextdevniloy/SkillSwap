import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { timeCreditAccounts, timeCreditTransactions } from "@/db/schema";
import { EmptyState, Stat } from "@/components/ui";
import { requirePageUser } from "@/lib/auth";
import { formatCredits } from "@/lib/credits";
import { formatDateTime, titleCase } from "@/lib/format";

export default async function CreditsPage() {
  const user = await requirePageUser();
  const [account] = await db.select().from(timeCreditAccounts).where(eq(timeCreditAccounts.userId, user.id));
  const txs = await db
    .select()
    .from(timeCreditTransactions)
    .where(eq(timeCreditTransactions.userId, user.id))
    .orderBy(desc(timeCreditTransactions.createdAt));
  const earned = txs.filter((t) => t.direction === "earn");
  const spent = txs.filter((t) => t.direction === "spend");

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ember">Time credits</p>
        <h1 className="font-display text-4xl">The ledger</h1>
        <p className="text-ink-soft">Balances never change without a matching transaction.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Stat label="Balance" value={formatCredits(account?.balanceHundredths ?? 0)} />
        <Stat
          label="Earned"
          value={formatCredits(earned.reduce((s, t) => s + t.amountHundredths, 0))}
        />
        <Stat
          label="Spent"
          value={formatCredits(spent.reduce((s, t) => s + t.amountHundredths, 0))}
        />
      </div>
      {txs.length === 0 ? (
        <EmptyState title="No movements yet" body="Complete a teaching session to earn credits." />
      ) : (
        <div className="card">
          <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-paper-2 text-xs uppercase tracking-[0.12em] text-ink-soft">
              <tr>
                <th className="px-4 py-3">When</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Balance after</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {txs.map((tx) => (
                <tr key={tx.id} className="border-t border-line">
                  <td className="px-4 py-3">{formatDateTime(tx.createdAt)}</td>
                  <td>{titleCase(tx.direction)}</td>
                  <td className={tx.direction === "spend" ? "text-ember" : "text-pine"}>
                    {tx.direction === "spend" ? "−" : "+"}
                    {formatCredits(tx.amountHundredths)}
                  </td>
                  <td>{formatCredits(tx.balanceAfter)}</td>
                  <td className="text-ink-soft">{tx.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      )}
    </div>
  );
}
