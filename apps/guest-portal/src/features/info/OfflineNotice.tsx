'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

import { Icon } from '@/components/ui/Icon';
import { useDialogFocus } from '@/features/event-detail/use-dialog-focus';

import { MessageScreen, mainActionClass, quietActionClass } from './MessageScreen';
import styles from './OfflineNotice.module.css';
import { useOnline } from './use-online';

interface BlockedVisit {
  readonly href: string;
  readonly fromPanel: boolean;
}

/** The page inside this site that a plain click would open, or null when it opens nothing new here. */
function visitOf(event: MouseEvent): BlockedVisit | null {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return null;
  }
  const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
  if (!(link instanceof HTMLAnchorElement)) return null;
  if ((link.target && link.target !== '_self') || link.hasAttribute('download')) return null;
  const url = new URL(link.href);
  if (url.origin !== window.location.origin) return null;
  if (url.pathname === window.location.pathname && url.search === window.location.search) {
    return null;
  }
  return {
    href: `${url.pathname}${url.search}${url.hash}`,
    fromPanel: link.closest('[role="dialog"], dialog') !== null,
  };
}

/**
 * Says when the connection drops. The page stays, so a QR code or a half-filled form is never lost.
 * Only a tap on another page, which can't load, brings up the full message.
 */
export function OfflineNotice() {
  const online = useOnline();
  const router = useRouter();
  /** The page they tapped while offline. */
  const waitingForRef = useRef<string | null>(null);

  // Back online: carry on to it.
  useEffect(() => {
    if (!online || waitingForRef.current === null) return;
    router.push(waitingForRef.current);
    waitingForRef.current = null;
  }, [online, router]);

  return online ? null : <Offline waitingForRef={waitingForRef} />;
}

function Offline({ waitingForRef }: { readonly waitingForRef: RefObject<string | null> }) {
  const [hidden, setHidden] = useState(false);
  const [blocked, setBlocked] = useState<BlockedVisit | null>(null);
  const [tries, setTries] = useState(0);
  const screen = useRef<HTMLDivElement>(null);

  const stay = useCallback(() => {
    waitingForRef.current = null;
    setBlocked(null);
    setHidden(true);
  }, [waitingForRef]);
  useDialogFocus(blocked !== null, screen, stay);

  useEffect(() => {
    const stop = (event: MouseEvent) => {
      const visit = visitOf(event);
      if (!visit || navigator.onLine) return;
      event.preventDefault();
      event.stopPropagation();
      waitingForRef.current = visit.href;
      setTries(0);
      setBlocked(visit);
    };
    window.addEventListener('click', stop, true);
    return () => {
      window.removeEventListener('click', stop, true);
    };
  }, [waitingForRef]);

  if (blocked) {
    return (
      <div
        ref={screen}
        role="dialog"
        aria-modal="true"
        aria-label="You’re offline"
        tabIndex={-1}
        className={`${styles['full'] ?? ''} ${blocked.fromPanel ? (styles['over'] ?? '') : ''}`}
      >
        <MessageScreen
          title="You’re offline"
          text={
            tries === 0
              ? 'Check your connection, then try again.'
              : 'Still no connection. The page opens by itself once you’re back.'
          }
        >
          <button
            type="button"
            className={mainActionClass}
            onClick={() => {
              setTries((count) => count + 1);
            }}
          >
            Try again
          </button>
          <button type="button" className={quietActionClass} onClick={stay}>
            Go back
          </button>
        </MessageScreen>
      </div>
    );
  }

  if (hidden) return null;
  return (
    <div className={styles['bar']}>
      <p role="status" className={styles['barWords']}>
        <strong>You’re offline</strong>
        <span>Check your connection, then try again.</span>
      </p>
      <button
        type="button"
        aria-label="Hide this message"
        className={styles['close']}
        onClick={() => {
          setHidden(true);
        }}
      >
        <Icon name="close" size={20} />
      </button>
    </div>
  );
}
