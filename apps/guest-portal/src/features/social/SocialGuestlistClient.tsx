'use client';

import Link from 'next/link';
import { useState } from 'react';

import { socialMutationReceiptSchema, socialGuestlistSchema } from '@c1rcle/contracts/guest-social';

import { Icon } from '@/components/ui/Icon';
import account from '@/features/profile/components/Account.module.css';
import { AccountPage, BackLink } from '@/features/profile/components/AccountPage';
import { GuestAvatar } from '@/features/profile/components/GuestAvatar';
import { csrfHeaders } from '@/lib/bff/csrf';

import styles from './Guestlist.module.css';
import { socialClient } from './social-client';

import type { SocialGuestlist } from '@c1rcle/contracts/guest-social';

export function SocialGuestlistClient({ initial }: { initial: SocialGuestlist }) {
  const [data, setData] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function hide() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await socialClient.put({
        path: `/api/social/events/${encodeURIComponent(data.event.id)}/visibility`,
        body: { hidden: !data.hiddenForMe },
        schema: socialMutationReceiptSchema,
        headers: csrfHeaders(),
      });
      setData(
        await socialClient.get({
          path: `/api/social/events/${encodeURIComponent(data.event.id)}/guestlist`,
          schema: socialGuestlistSchema,
        }),
      );
    } catch {
      setError('We couldn’t change that. Try again.');
    } finally {
      setBusy(false);
    }
  }
  async function more() {
    if (!data.nextCursor || busy) return;
    setBusy(true);
    setError('');
    try {
      const page = await socialClient.get({
        path: `/api/social/events/${encodeURIComponent(data.event.id)}/guestlist?cursor=${encodeURIComponent(data.nextCursor)}`,
        schema: socialGuestlistSchema,
      });
      setData({
        ...page,
        items: [
          ...new Map([...data.items, ...page.items].map((guest) => [guest.id, guest])).values(),
        ],
      });
    } catch {
      setError('We couldn’t load more people. Try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <AccountPage>
      <BackLink href={`/event/${encodeURIComponent(data.event.slug)}`}>{data.event.title}</BackLink>
      <h1 className={account['live']}>Who’s going</h1>
      <p className={account['lead']}>
        Guests who chose to show up here. It isn’t everyone with a ticket.
      </p>
      <div className={styles['split']}>
        <div className={styles['you']}>
          <label htmlFor="hide-me-here" className={styles['toggle']}>
            <span className={account['words']}>
              <span className={account['key']}>Hide me on this night</span>
              <span id="hide-me-detail" className={account['detail']}>
                Takes this night off your profile and you off this page. Your ticket stays the same.
              </span>
            </span>
            <input
              id="hide-me-here"
              type="checkbox"
              role="switch"
              aria-label="Hide me on this night"
              aria-describedby="hide-me-detail"
              checked={data.hiddenForMe}
              disabled={busy}
              onChange={() => void hide()}
              className={account['switch']}
            />
          </label>
          <Link href="/profile?view=settings&section=social" className={account['link']}>
            All privacy settings
          </Link>
          {error && (
            <p role="alert" className={account['alert']}>
              {error}
            </p>
          )}
        </div>
        <div>
          {data.items.length === 0 ? (
            <p className={styles['none']}>Nobody is showing up here yet.</p>
          ) : (
            <ul className={styles['people']}>
              {data.items.map((guest) => (
                <li key={guest.id}>
                  <Link
                    href={`/profile/${encodeURIComponent(guest.id)}`}
                    className={account['line']}
                  >
                    <GuestAvatar name={guest.displayName} url={guest.avatarUrl} size="small" />
                    <span className={account['words']}>
                      <span className={account['key']}>{guest.displayName}</span>
                      {guest.interests.length > 0 ? (
                        <span className={account['detail']}>{guest.interests.join(', ')}</span>
                      ) : null}
                    </span>
                    <Icon name="next" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {data.nextCursor && (
            <button
              type="button"
              className={`${account['soft'] ?? ''} ${account['gapTop'] ?? ''}`}
              disabled={busy}
              onClick={() => void more()}
            >
              Show more people
            </button>
          )}
        </div>
      </div>
    </AccountPage>
  );
}
