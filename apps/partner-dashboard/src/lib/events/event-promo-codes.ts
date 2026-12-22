import { createPromoCodeSchema } from '@c1rcle/contracts';

import { productLocalInputToIsoInstant } from './event-time';
import { issueMessages } from './field-issues';

import type { FieldIssue } from './field-issues';
import type { EventEditorDraft } from '@/data/partner-data-source';

export const PROMO_CODES_FIELD = 'promo-codes';
export const promoField = (id: string, part: 'code' | 'discount' | 'quantity' | 'ends') =>
  `promo-${id}-${part}`;

export function validatePromoDraft(
  draft: Pick<EventEditorDraft, 'promoCodes' | 'promoCodeSettings'>,
): string[] {
  return issueMessages(promoDraftIssues(draft));
}

export function promoDraftIssues(
  draft: Pick<EventEditorDraft, 'promoCodes' | 'promoCodeSettings'>,
): FieldIssue[] {
  const errors: FieldIssue[] = [];
  if (draft.promoCodes.length && !draft.promoCodeSettings)
    return [
      {
        field: PROMO_CODES_FIELD,
        message: 'Complete the promo-code details in Advanced setup.',
      },
    ];
  const codes = new Set<string>();
  for (const [index, promo] of (draft.promoCodeSettings ?? []).entries()) {
    const label = `Promo ${String(index + 1)}`;
    const code = promo.code.trim().toUpperCase();
    const codeField = promoField(promo.id, 'code');
    if (!code || code.length > 40)
      errors.push({ field: codeField, message: `${label}: enter a code of 1–40 characters.` });
    if (codes.has(code)) errors.push({ field: codeField, message: `${label}: use a unique code.` });
    codes.add(code);
    if (
      !Number.isFinite(promo.discountValue) ||
      promo.discountValue <= 0 ||
      (promo.discountType === 'percent' &&
        (!Number.isInteger(promo.discountValue) || promo.discountValue > 100))
    )
      errors.push({
        field: promoField(promo.id, 'discount'),
        message: `${label}: enter a valid discount${promo.discountType === 'percent' ? ' from 1–100%' : ''}.`,
      });
    if (promo.quantity !== null && (!Number.isInteger(promo.quantity) || promo.quantity < 1))
      errors.push({
        field: promoField(promo.id, 'quantity'),
        message: `${label}: quantity must be a positive whole number.`,
      });
    if (promo.endsAt) {
      const expiry = productLocalInputToIsoInstant(promo.endsAt);
      if (!expiry || Date.parse(expiry) <= Date.now())
        errors.push({
          field: promoField(promo.id, 'ends'),
          message: `${label}: choose a future expiry in IST.`,
        });
    }
  }
  return errors;
}

export function promoRequestsFromDraft(
  draft: Pick<EventEditorDraft, 'promoCodes' | 'promoCodeSettings'>,
) {
  const errors = validatePromoDraft(draft);
  if (errors.length) throw new Error(errors.join(' '));
  return (draft.promoCodeSettings ?? []).map((promo) =>
    createPromoCodeSchema.parse({
      code: promo.code.trim().toUpperCase(),
      type: 'multi_use',
      discountType: promo.discountType,
      discountValue:
        promo.discountType === 'fixed'
          ? Math.round(promo.discountValue * 100)
          : promo.discountValue,
      discountFundingOwner: promo.fundingOwner,
      maxRedemptions: promo.quantity,
      endsAt: promo.endsAt ? productLocalInputToIsoInstant(promo.endsAt) : null,
    }),
  );
}
