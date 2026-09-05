export class InsufficientCreditsError extends Error {
  constructor(message = "Not enough time credits for this session.") {
    super(message);
    this.name = "InsufficientCreditsError";
  }
}

export class InvalidCreditAmountError extends Error {
  constructor(message = "Credit amount must be greater than zero.") {
    super(message);
    this.name = "InvalidCreditAmountError";
  }
}

export function minutesToHundredths(minutes: number) {
  return Math.round((minutes / 60) * 100);
}

export function hundredthsToCredits(hundredths: number) {
  return hundredths / 100;
}

export function formatCredits(hundredths: number) {
  return `${(hundredths / 100).toFixed(2)} TC`;
}

export function assertSufficientCredits(balanceHundredths: number, spendHundredths: number) {
  if (spendHundredths <= 0) {
    throw new InvalidCreditAmountError();
  }
  if (balanceHundredths < spendHundredths) {
    throw new InsufficientCreditsError();
  }
}

export function applyLedgerEntry(balanceHundredths: number, deltaHundredths: number) {
  const next = balanceHundredths + deltaHundredths;
  if (next < 0) {
    throw new InsufficientCreditsError();
  }
  return next;
}

export const SIGNUP_BONUS_HUNDREDTHS = 300;
