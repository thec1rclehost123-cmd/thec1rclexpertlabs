'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { useSession } from '@c1rcle/auth';
import { eventCoverRedemptionChallengeDtoSchema } from '@c1rcle/contracts';

import { formatEventTime, formatMoney } from '@/features/event-detail/event-detail-format';
import { PassScreen } from '@/features/tickets/components/PassScreen';
import styles from '@/features/tickets/components/PassScreen.module.css';
import { bffClient } from '@/lib/bff/bff-client';
import { csrfHeaders } from '@/lib/bff/csrf';

import type { EventCoverRedemptionChallengeDto } from '@c1rcle/contracts';

export default function EventCoverConfirmPage() {
  const params = useParams<{ challengeId: string }>();
  const challengeId = params.challengeId;
  const { isAuthenticated, isLoading: sessionLoading } = useSession();
  const [challenge, setChallenge] = useState<EventCoverRedemptionChallengeDto | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'confirmed' | 'failed'>('loading');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !challengeId) return;
    let cancelled = false;
    void bffClient
      .get({
        path: `/api/wallet/event-cover-redemption-challenges/${encodeURIComponent(challengeId)}`,
        schema: eventCoverRedemptionChallengeDtoSchema,
      })
      .then((result) => {
        if (cancelled) return;
        setChallenge(result);
        setState(
          result.status === 'confirmed'
            ? 'confirmed'
            : result.status === 'pending'
              ? 'ready'
              : 'failed',
        );
      })
      .catch(() => {
        if (!cancelled) setState('failed');
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, challengeId]);

  async function confirm() {
    if (!challengeId || busy) return;
    setBusy(true);
    try {
      const result = await bffClient.post({
        path: `/api/wallet/event-cover-redemption-challenges/${encodeURIComponent(challengeId)}`,
        body: {},
        headers: csrfHeaders(),
        schema: eventCoverRedemptionChallengeDtoSchema,
      });
      setChallenge(result);
      setState('confirmed');
    } catch {
      setState('failed');
    } finally {
      setBusy(false);
    }
  }

  if (sessionLoading || (isAuthenticated && state === 'loading'))
    return (
      <PassScreen
        look="loading"
        lettering=""
        stub=""
        stubNote=""
        title="Opening your cover"
        text={<p>This takes a second.</p>}
      />
    );
  if (!isAuthenticated)
    return (
      <PassScreen
        lettering="Cover"
        stub="Your cover"
        stubNote="Log in to see it"
        title="Pay with your cover"
        text={<p>Log in with the account that has the ticket, then check the amount.</p>}
      >
        <div className={styles['buttons']}>
          <Link
            className={styles['main']}
            href={`/login?next=${encodeURIComponent(`/event-cover-confirm/${challengeId}`)}`}
          >
            Log in to check
          </Link>
        </div>
      </PassScreen>
    );
  if (state === 'failed' || !challenge)
    return (
      <PassScreen
        look="grey"
        announce="alert"
        lettering="Cover"
        stub="Not used"
        stubNote="Ask the venue"
        title="This request isn’t open"
        text={
          <p>
            It may have run out or been used already, or it belongs to another account. Ask the
            venue to start again.
          </p>
        }
      >
        <div className={styles['buttons']}>
          <Link href="/tickets" className={styles['main']}>
            Go to my tickets
          </Link>
        </div>
      </PassScreen>
    );

  const cover = formatMoney(challenge.amountPaise);
  const confirmed = state === 'confirmed';
  return (
    <PassScreen
      lettering="Cover"
      stub={cover}
      stubNote={confirmed ? 'Confirmed' : 'From your cover'}
      focusTitle={confirmed}
      title={confirmed ? 'Cover confirmed' : `Use ${cover} of your cover?`}
      text={
        <p>
          {confirmed
            ? 'The venue can finish your order now.'
            : `Only say yes if this matches what you ordered. It runs out at ${formatEventTime(challenge.expiresAt)}.`}
        </p>
      }
    >
      <dl className={styles['rows']}>
        <div>
          <dt>Cover to use</dt>
          <dd>{cover}</dd>
        </div>
        <div>
          <dt>Order total</dt>
          <dd>{formatMoney(challenge.grossSpendPaise)}</dd>
        </div>
        <div>
          <dt>For</dt>
          <dd>{challenge.categories.join(', ')}</dd>
        </div>
      </dl>
      <div className={styles['buttons']}>
        {confirmed ? (
          <Link href="/tickets" className={styles['main']}>
            Go to my tickets
          </Link>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => void confirm()}
            className={styles['main']}
          >
            {busy ? 'Confirming…' : 'Yes, use my cover'}
          </button>
        )}
      </div>
    </PassScreen>
  );
}
