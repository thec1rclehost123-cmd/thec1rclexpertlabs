/*
 * Refund rules agreed on 2026-12-28 for the website and the app: a guest asks, the team checks and
 * answers in Help. Nothing is cancelled or paid back on the spot.
 */

/** What each pass was worth, without the booking fee. Offers and codes are shared out. */
export const passValues = (prices: readonly number[], paid: number): number[] => {
  const sum = prices.reduce((a, b) => a + b, 0);
  if (!sum) return prices.map(() => 0);
  const shares = prices.map((price) => Math.round((paid * price) / sum));
  const last = shares.length - 1;
  shares[last] = (shares[last] ?? 0) + paid - shares.reduce((a, b) => a + b, 0);
  return shares;
};

/** Passes that can be asked about: still the guest's own, and not refunded already. */
export const askable = (
  count: number,
  sent: Readonly<Record<number, unknown>>,
  refunded: Readonly<Record<number, unknown>>,
): number[] =>
  Array.from({ length: count }, (_, i) => i + 1).filter((pass) => !sent[pass] && !refunded[pass]);
