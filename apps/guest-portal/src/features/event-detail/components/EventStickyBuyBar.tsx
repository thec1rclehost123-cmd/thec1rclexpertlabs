'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

import { getEventAccentClasses } from '../eventDetailPalette';

import type { EventAccentTone } from '../types/event-detail.types';

/**
 * Buy bar for phones and tablets; on desktop the ticket panel stays in view.
 * It steps aside while the ticket panel or the footer is on screen, so it never
 * covers the ticket options or the footer links.
 */
export function EventStickyBuyBar({
  accentTone,
  href,
  label,
}: {
  accentTone: EventAccentTone;
  href: string;
  label: string;
}) {
  const [hidden, setHidden] = useState(false);
  const accent = getEventAccentClasses(accentTone);

  useEffect(() => {
    if (typeof IntersectionObserver !== 'function') return;
    const targets = [
      document.getElementById('ticket-options'),
      document.querySelector('footer'),
    ].filter((element) => element !== null);
    const onScreen = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) onScreen.add(entry.target);
        else onScreen.delete(entry.target);
      }
      setHidden(onScreen.size > 0);
    });
    for (const target of targets) observer.observe(target);
    return () => {
      observer.disconnect();
    };
  }, []);

  if (hidden) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-black/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 lg:hidden">
      <Link
        href={href}
        className={`mx-auto flex min-h-14 max-w-xl items-center justify-center rounded-full px-7 py-3 text-center text-sm font-black text-white transition-transform hover:scale-[1.015] active:scale-[0.985] motion-reduce:transition-none ${accent.solid}`}
      >
        {label}
      </Link>
    </div>
  );
}
