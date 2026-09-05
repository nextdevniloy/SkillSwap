import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  InsufficientCreditsError,
  InvalidCreditAmountError,
  applyLedgerEntry,
  assertSufficientCredits,
  minutesToHundredths,
} from "@/lib/credits";

describe("time credit ledger", () => {
  it("converts teaching hours into credits", () => {
    assert.equal(minutesToHundredths(60), 100);
    assert.equal(minutesToHundredths(90), 150);
    assert.equal(minutesToHundredths(120), 200);
  });

  it("prevents negative balances", () => {
    assert.throws(() => applyLedgerEntry(100, -150), InsufficientCreditsError);
    assert.equal(applyLedgerEntry(200, -150), 50);
    assert.equal(applyLedgerEntry(100, 200), 300);
  });

  it("blocks spending more than the available balance", () => {
    assert.throws(() => assertSufficientCredits(50, 100), InsufficientCreditsError);
    assert.doesNotThrow(() => assertSufficientCredits(100, 100));
    assert.throws(() => assertSufficientCredits(100, 0), InvalidCreditAmountError);
  });
});
