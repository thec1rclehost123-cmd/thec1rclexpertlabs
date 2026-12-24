'use client';

import Link from 'next/link';
import { useState } from 'react';

import { getEventAccentClasses } from '../eventDetailPalette';

import type { EventAccentTone, EventDetailTicketTier } from '../types/event-detail.types';

const moneyFormatter = new Intl.NumberFormat('en-IN', {
  currency: 'INR',
  maximumFractionDigits: 0,
  style: 'currency',
});

export function EventTicketSelectorClient({
  accentTone,
  eventId,
  initialVisibleCount = 3,
  tiers,
}: {
  accentTone: EventAccentTone;
  eventId: string;
  initialVisibleCount?: number;
  tiers: readonly EventDetailTicketTier[];
}) {
  const [selectedTier, setSelectedTier] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const selected = tiers.find((tier) => tier.id === selectedTier) ?? null;
  const [expanded, setExpanded] = useState(false);
  const accent = getEventAccentClasses(accentTone);
  const hasHiddenTiers = tiers.length > initialVisibleCount;
  const visibleTiers = expanded ? tiers : tiers.slice(0, initialVisibleCount);

  return (
    <section
      id="ticket-options"
      aria-labelledby="ticket-options-heading"
      className={`rounded-[1.75rem] border bg-black/65 p-5 backdrop-blur-xl ${accent.border} ${accent.eventGlow}`}
    >
      <p className="text-[9px] font-black uppercase tracking-[0.28em] text-white/40">Admission</p>
      <div className="mt-2 flex items-end justify-between gap-4">
        <h2 id="ticket-options-heading" className="text-2xl font-black uppercase tracking-tight">
          Get on the list
        </h2>
        <span className={`text-[9px] font-black uppercase tracking-[0.18em] ${accent.text}`}>
          {tiers.length} {tiers.length === 1 ? 'option' : 'options'}
        </span>
      </div>

      <div className="mt-5 space-y-2.5">
        {visibleTiers.map((tier) => {
          const isSelected = selectedTier === tier.id;
          const price = tier.price ? moneyFormatter.format(tier.price.amountPaise / 100) : 'Free';

          return (
            <button
              key={tier.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => {
                setSelectedTier(tier.id);
                setQuantity(1);
              }}
              className={`flex min-h-16 w-full items-center justify-between gap-4 rounded-2xl border px-4 py-3 text-left transition-colors motion-reduce:transition-none ${
                isSelected
                  ? accent.selected
                  : 'border-white/10 bg-white/[0.045] hover:bg-white/[0.08]'
              }`}
            >
              <span>
                <span className="block text-sm font-bold text-white">{tier.name}</span>
                <span className="mt-1 block text-[10px] uppercase tracking-[0.14em] text-white/35">
                  {tier.description}
                </span>
              </span>
              <span className="text-right">
                <span className="block text-sm font-black text-white">{price}</span>
                <span className="mt-1 block text-[9px] uppercase tracking-[0.14em] text-white/30">
                  Max {tier.maximumQuantity} per order
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {hasHiddenTiers && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => {
            setExpanded((current) => !current);
          }}
          className={`mt-3 flex min-h-11 w-full items-center justify-center rounded-full border px-5 py-3 text-[10px] font-black uppercase tracking-[0.2em] transition-colors motion-reduce:transition-none ${accent.border} ${accent.text} hover:bg-white/[0.07]`}
        >
          {expanded
            ? 'Show fewer tiers'
            : `View ${String(tiers.length - initialVisibleCount)} more`}
        </button>
      )}

      {selected ? (
        <>
          <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.045] px-4 py-3">
            <span className="text-[10px] font-black uppercase tracking-[0.18em] text-white/55">
              Quantity
            </span>
            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-black/40 p-1">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={quantity <= 1}
                onClick={() => {
                  setQuantity((current) => Math.max(1, current - 1));
                }}
                className="flex size-8 items-center justify-center rounded-full text-sm font-bold text-white transition-colors hover:bg-white/10 disabled:opacity-20"
              >
                -
              </button>
              <span aria-live="polite" className="w-6 text-center text-xs font-black text-white">
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={quantity >= selected.maximumQuantity}
                onClick={() => {
                  setQuantity((current) => Math.min(selected.maximumQuantity, current + 1));
                }}
                className="flex size-8 items-center justify-center rounded-full text-sm font-bold text-white transition-colors hover:bg-white/10 disabled:opacity-20"
              >
                +
              </button>
            </div>
          </div>
          <Link
            href={`/checkout/${eventId}?tier=${encodeURIComponent(selected.id)}&qty=${String(quantity)}`}
            className="mt-3 flex min-h-11 w-full items-center justify-center rounded-full bg-white px-5 py-3 text-center text-[10px] font-black uppercase tracking-[0.2em] text-black"
          >
            Continue to checkout
          </Link>
        </>
      ) : (
        <button
          type="button"
          disabled
          className="mt-5 min-h-11 w-full cursor-not-allowed rounded-full border border-white/10 bg-white/[0.06] px-5 py-3 text-[10px] font-black uppercase tracking-[0.2em] text-white/40"
        >
          Select a ticket type
        </button>
      )}
    </section>
  );
}
