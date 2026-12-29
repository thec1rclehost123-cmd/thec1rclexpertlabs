/** Things a guest can add to their tickets. Sample prices. */
export interface Extra {
  readonly id: string;
  readonly name: string;
  readonly note: string;
  readonly price: number;
  /** Most in one order. */
  readonly max?: number;
  /** One for each person instead. */
  readonly each?: boolean;
}

const EXTRAS: Record<string, readonly Extra[]> = {
  signal: [
    { id: 'parking', name: 'Car parking', note: 'One car, from 8 PM to close', price: 200, max: 1 },
    { id: 'cloakroom', name: 'Cloakroom', note: 'One bag or jacket', price: 100, each: true },
    {
      id: 'merchandise',
      name: 'No Signal T-shirt',
      note: 'Pick your size at the club',
      price: 899,
      max: 4,
    },
  ],
};
EXTRAS['nosig'] = EXTRAS['signal'] ?? [];

export type Picked = Record<string, number>;

export const extrasOf = (event: string): readonly Extra[] => EXTRAS[event] ?? [];

/** What was picked, as lines on the bill. */
export const extraLines = (event: string, picked: Picked): { n: string; v: number }[] =>
  extrasOf(event)
    .filter((x) => picked[x.id])
    .map((x) => ({ n: `${String(picked[x.id])} ${x.name}`, v: (picked[x.id] ?? 0) * x.price }));
