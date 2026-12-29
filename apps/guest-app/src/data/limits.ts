/** Agreed rules for tickets. The server checks them too. */

/** Most tickets in one order. */
export const MAX_ORDER = 10;
/** A free ticket is one for each person. */
export const MAX_FREE = 1;

export interface Kind {
  readonly price: number;
  readonly left?: number;
}

/** How many of one kind a guest may still add. */
export const canAdd = (kind: Kind, have: number, inOrder: number): boolean =>
  inOrder < MAX_ORDER &&
  have < (kind.price === 0 ? MAX_FREE : MAX_ORDER) &&
  have < (kind.left ?? MAX_ORDER);

/** Booking fee and GST together, and each part of it. */
export const feesOn = (subtotal: number): { total: number; fee: number; gst: number } => {
  const total = Math.round(subtotal * 0.059);
  const fee = Math.round(total / 1.18);
  return { total, fee, gst: total - fee };
};
