'use client';

import { useEffect, useState } from 'react';

import {
  socialMutationReceiptSchema,
  guestSocialPrivacyStateSchema,
} from '@c1rcle/contracts/guest-social';

import account from '@/features/profile/components/Account.module.css';
import settings from '@/features/profile/components/Settings.module.css';
import { csrfHeaders } from '@/lib/bff/csrf';

import { socialClient } from './social-client';

import type { GuestSocialPrivacyState } from '@c1rcle/contracts/guest-social';

const LOAD_ERROR = 'We couldn’t load your privacy settings. Try again.';

const switches = [
  ['profileVisible', 'Show my profile', 'Other guests can open your profile.'],
  [
    'showOnGuestlists',
    'Show me on Who’s going',
    'Your name and photo show on nights you’ve booked.',
  ],
  [
    'showUpcomingEvents',
    'Show my next nights on my profile',
    'Guests who open your profile see what you’ve booked.',
  ],
] as const;

type Choices = Pick<GuestSocialPrivacyState, (typeof switches)[number][0]>;

function choicesOf(state: GuestSocialPrivacyState): Choices {
  const { profileVisible, showOnGuestlists, showUpcomingEvents } = state;
  return { profileVisible, showOnGuestlists, showUpcomingEvents };
}

export function SocialPrivacyPanel() {
  const [state, setState] = useState<GuestSocialPrivacyState | null>(null);
  /** What the server last confirmed, to know if there is anything to save. */
  const [confirmed, setConfirmed] = useState<Choices | null>(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  async function load() {
    setError('');
    try {
      const fresh = await socialClient.get({
        path: '/api/social/privacy',
        schema: guestSocialPrivacyStateSchema,
      });
      // Switches the guest has flipped but not saved yet stay as they are.
      setState((current) => (current ? { ...fresh, ...choicesOf(current) } : fresh));
      setConfirmed(choicesOf(fresh));
    } catch {
      setError(LOAD_ERROR);
    }
  }
  useEffect(() => {
    let active = true;
    void socialClient
      .get({ path: '/api/social/privacy', schema: guestSocialPrivacyStateSchema })
      .then((value) => {
        if (!active) return;
        setState(value);
        setConfirmed(choicesOf(value));
      })
      .catch(() => {
        if (active) setError(LOAD_ERROR);
      });
    return () => {
      active = false;
    };
  }, []);
  async function save() {
    if (!state || busy) return;
    setBusy(true);
    setError('');
    setSaved(false);
    try {
      const fresh = await socialClient.put({
        path: '/api/social/privacy',
        body: choicesOf(state),
        headers: csrfHeaders(),
        schema: guestSocialPrivacyStateSchema,
      });
      setState(fresh);
      setConfirmed(choicesOf(fresh));
      setSaved(true);
    } catch {
      setError('We couldn’t save your privacy settings. Try again.');
    } finally {
      setBusy(false);
    }
  }
  async function remove(kind: 'blocks' | 'events', id: string) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await socialClient.put({
        path:
          kind === 'blocks'
            ? `/api/social/blocks/${encodeURIComponent(id)}`
            : `/api/social/events/${encodeURIComponent(id)}/visibility`,
        body: kind === 'blocks' ? { blocked: false } : { hidden: false },
        schema: socialMutationReceiptSchema,
        headers: csrfHeaders(),
      });
      await load();
    } catch {
      setError('We couldn’t save that change. Try again.');
    } finally {
      setBusy(false);
    }
  }
  const isDirty =
    state !== null && switches.some(([key]) => confirmed !== null && state[key] !== confirmed[key]);

  return (
    <section aria-labelledby="social-privacy-title">
      <h2 id="social-privacy-title" className={settings['heading']}>
        Privacy
      </h2>
      {!state ? (
        error ? (
          <>
            <p role="alert" className={account['note']}>
              {error}
            </p>
            <button
              type="button"
              className={`${account['orange'] ?? ''} ${account['gapTop'] ?? ''}`}
              onClick={() => void load()}
            >
              Try again
            </button>
          </>
        ) : (
          <p role="status" className={account['note']}>
            Loading your privacy settings…
          </p>
        )
      ) : (
        <>
          <div className={settings['list']}>
            {switches.map(([key, label, detail]) => (
              <label key={key} htmlFor={`social-${key}`} className={account['line']}>
                <span className={account['words']}>
                  <span className={account['key']}>{label}</span>
                  <span id={`social-${key}-detail`} className={account['detail']}>
                    {detail}
                  </span>
                </span>
                <input
                  id={`social-${key}`}
                  type="checkbox"
                  role="switch"
                  aria-label={label}
                  aria-describedby={`social-${key}-detail`}
                  checked={state[key]}
                  disabled={busy || (key !== 'profileVisible' && !state.profileVisible)}
                  onChange={(event) => {
                    setState({ ...state, [key]: event.target.checked });
                    setSaved(false);
                  }}
                  className={account['switch']}
                />
              </label>
            ))}
          </div>
          <p className={settings['help']}>
            Other guests never see your email, phone number or birthday.
          </p>
          <div className={settings['save']}>
            <button
              type="button"
              className={account['orange']}
              disabled={busy || !isDirty}
              onClick={() => void save()}
            >
              {busy ? 'Saving…' : 'Save changes'}
            </button>
          </div>
          {error && (
            <p role="alert" className={account['alert']}>
              {error}
            </p>
          )}
          {saved && (
            <p role="status" className={account['good']}>
              Privacy settings saved
            </p>
          )}
          <section aria-labelledby="blocked-guests-heading">
            <h3 id="blocked-guests-heading" className={settings['small']}>
              Blocked people
            </h3>
            {state.blockedUsers.length === 0 ? (
              <p className={settings['plain']}>You haven’t blocked anyone.</p>
            ) : (
              <ul>
                {state.blockedUsers.map((guest) => (
                  <li key={guest.id} className={account['line']}>
                    <span className={`${account['words'] ?? ''} ${account['key'] ?? ''}`}>
                      {guest.displayName}
                    </span>
                    <button
                      type="button"
                      aria-label={`Unblock ${guest.displayName}`}
                      className={account['link']}
                      disabled={busy}
                      onClick={() => void remove('blocks', guest.id)}
                    >
                      Unblock
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
          {state.hiddenEvents.length > 0 && (
            <section aria-labelledby="hidden-events-heading">
              <h3 id="hidden-events-heading" className={settings['small']}>
                Nights you’re hidden on
              </h3>
              <ul>
                {state.hiddenEvents.map((event) => (
                  <li key={event.id} className={account['line']}>
                    <span className={`${account['words'] ?? ''} ${account['key'] ?? ''}`}>
                      {event.title}
                    </span>
                    <button
                      type="button"
                      aria-label={`Show me on ${event.title}`}
                      className={account['link']}
                      disabled={busy}
                      onClick={() => void remove('events', event.id)}
                    >
                      Show me
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </section>
  );
}
