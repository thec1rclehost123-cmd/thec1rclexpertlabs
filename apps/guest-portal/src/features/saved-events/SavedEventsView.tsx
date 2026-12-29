'use client';
import Link from 'next/link';
import { useState } from 'react';

import { savedEventPageSchema, savedEventStateSchema } from '@c1rcle/contracts/saved-events';

import { EventCard } from '@/components/ui/EventCards';
import { Icon } from '@/components/ui/Icon';
import account from '@/features/profile/components/Account.module.css';
import {
  AccountPage,
  BackLink,
  EmptyPosters,
  SectionHeading,
} from '@/features/profile/components/AccountPage';
import { csrfHeaders } from '@/lib/bff/csrf';

import { savedClient } from './client';
import { savedCard, savedGroup } from './saved-cards';
import styles from './SavedEvents.module.css';

import type { ExploreEvent } from '@/features/explore/types/explore.types';
import type { SavedEventPage } from '@c1rcle/contracts/saved-events';

const groups = [
  { name: 'weekend', first: 'This', second: 'weekend' },
  { name: 'later', first: 'Coming', second: 'up' },
  { name: 'past', first: 'Earlier', second: 'nights' },
] as const;

export function SavedEventsView({
  initial,
  cards = [],
  now,
}: {
  initial: SavedEventPage;
  /** The same events with their venue and price, where the server could read them. */
  cards?: readonly ExploreEvent[];
  /** When the server made the page, so both sides sort nights the same way. */
  now: number;
}) {
  const [page, setPage] = useState(initial);
  /** Events taken off the list on this visit. They stay in place so they can be put back. */
  const [removed, setRemoved] = useState<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const detailed = new Map(cards.map((card) => [card.id, card]));

  async function change(id: string, saved: boolean) {
    if (busy) return;
    setBusy(id);
    setError('');
    try {
      const state = await savedClient.put({
        path: `/api/saved-events/${encodeURIComponent(id)}`,
        body: { saved },
        schema: savedEventStateSchema,
        headers: csrfHeaders(),
      });
      setRemoved((current) => {
        const next = new Set(current);
        if (state.saved) next.delete(id);
        else next.add(id);
        return next;
      });
    } catch {
      setError(
        saved ? 'We couldn’t put this back. Try again.' : 'We couldn’t remove this. Try again.',
      );
    } finally {
      setBusy('');
    }
  }
  async function more() {
    if (busy || !page.nextCursor) return;
    setBusy('more');
    setError('');
    try {
      const next = await savedClient.get({
        path: `/api/saved-events?cursor=${encodeURIComponent(page.nextCursor)}`,
        schema: savedEventPageSchema,
      });
      setPage((value) => ({
        ...next,
        items: [
          ...new Map([...value.items, ...next.items].map((item) => [item.eventId, item])).values(),
        ],
      }));
    } catch {
      setError('We couldn’t load more. Try again.');
    } finally {
      setBusy('');
    }
  }
  const items = page.items.map((item) => ({
    id: item.eventId,
    card: item.event && (detailed.get(item.event.id) ?? savedCard(item.event)),
  }));
  const shown = groups
    .map((group) => ({
      ...group,
      items: items
        .filter(({ card }) => (card ? savedGroup(card.startsAt, now) : 'past') === group.name)
        .toSorted((left, right) => {
          if (!left.card || !right.card) return Number(!left.card) - Number(!right.card);
          const order = Date.parse(left.card.startsAt) - Date.parse(right.card.startsAt);
          return group.name === 'past' ? -order : order;
        }),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <AccountPage>
      <BackLink />
      <h1 className={account['live']}>Saved events</h1>
      {error && (
        <p role="alert" className={styles['toast']}>
          {error}
        </p>
      )}
      {shown.map((group) => (
        <section
          key={group.name}
          aria-labelledby={`saved-${group.name}`}
          className={styles['group']}
        >
          <SectionHeading id={`saved-${group.name}`} first={group.first} second={group.second} />
          <ul className={account['grid']}>
            {group.items.map(({ id, card }) => {
              const isRemoved = removed.has(id);
              return (
                <li key={id} className={styles['item']}>
                  <div
                    inert={isRemoved}
                    className={`${styles['card'] ?? ''} ${isRemoved ? (styles['faded'] ?? '') : ''}`}
                  >
                    {card ? (
                      <EventCard event={card} />
                    ) : (
                      <p className={styles['gone']}>This event isn’t available any more</p>
                    )}
                  </div>
                  {isRemoved ? (
                    <div role="status" className={styles['removed']}>
                      <span>Removed</span>
                      <button
                        type="button"
                        aria-label={card ? `Put ${card.title} back` : 'Put this event back'}
                        disabled={Boolean(busy)}
                        onClick={() => void change(id, true)}
                        className={styles['undo']}
                      >
                        Undo
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-label={
                        card ? `Remove ${card.title} from saved` : 'Remove this event from saved'
                      }
                      disabled={Boolean(busy)}
                      onClick={() => void change(id, false)}
                      className={styles['heart']}
                    >
                      <Icon name="heart" filled />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {items.length === 0 && !page.nextCursor ? (
        <EmptyPosters title="No saved events" text="Tap the heart on any event to keep it here.">
          <Link href="/explore" className={account['orange']}>
            Browse events
          </Link>
        </EmptyPosters>
      ) : null}
      {page.nextCursor && (
        <div className={styles['more']}>
          <button
            type="button"
            className={account['soft']}
            disabled={Boolean(busy)}
            onClick={() => void more()}
          >
            {busy === 'more' ? 'Loading…' : 'Show more'}
          </button>
        </div>
      )}
    </AccountPage>
  );
}
