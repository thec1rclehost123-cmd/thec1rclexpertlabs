'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { PRODUCT_TIME_ZONE } from '@c1rcle/contracts';
import { CloseIcon, NotificationIcon } from '@c1rcle/icons';

import { Skeleton } from '@/components/partner-v3/States';
import {
  loadPartnerInbox,
  markAllPartnerNotificationsRead,
  markPartnerNotificationRead,
} from '@/lib/notifications/partner-inbox-repository';

import styles from './partner-v3.module.css';

import type { StudioRole } from '@/studios/studio-config';
import type { NotificationDto, NotificationsListResponse } from '@c1rcle/contracts';

type InboxState = 'idle' | 'loading' | 'loaded' | 'error';

function usePartnerInbox(organizationId: string | null, enabled: boolean, limit: number) {
  const [state, setState] = useState<InboxState>('idle');
  const [data, setData] = useState<NotificationsListResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    if (!enabled || !organizationId) return;
    const lifecycle = { cancelled: false };
    void loadPartnerInbox(organizationId, limit)
      .then((result) => {
        if (lifecycle.cancelled) return;
        setData(result);
        setState('loaded');
      })
      .catch(() => {
        if (lifecycle.cancelled) return;
        setError('Notifications could not be loaded. Retry to check the current inbox.');
        setState('error');
      });
    return () => {
      lifecycle.cancelled = true;
    };
  }, [enabled, limit, organizationId, retry]);

  const markRead = async (notificationId: string) => {
    if (!organizationId || busyId !== null) return;
    setBusyId(notificationId);
    setError(null);
    try {
      const updated = await markPartnerNotificationRead(organizationId, notificationId);
      setData((current) => {
        if (current === null) return current;
        const wasUnread = current.items.some((item) => item.id === notificationId && !item.read);
        return {
          ...current,
          items: current.items.map((item) => (item.id === notificationId ? updated : item)),
          unreadCount: Math.max(0, current.unreadCount - (wasUnread ? 1 : 0)),
        };
      });
    } catch {
      setError('This notification could not be marked as read. Retry the action.');
    } finally {
      setBusyId(null);
    }
  };

  const markAllRead = async () => {
    if (!organizationId || busyId !== null) return;
    setBusyId('all');
    setError(null);
    try {
      await markAllPartnerNotificationsRead(organizationId);
      setData((current) =>
        current === null
          ? current
          : {
              ...current,
              items: current.items.map((item) => ({ ...item, read: true })),
              unreadCount: 0,
            },
      );
    } catch {
      setError('Notifications could not be marked as read. Retry the action.');
    } finally {
      setBusyId(null);
    }
  };

  const loadMore = async () => {
    if (!organizationId || !data?.nextCursor || loadingMore || busyId !== null) return;
    setLoadingMore(true);
    setError(null);
    try {
      const nextPage = await loadPartnerInbox(organizationId, limit, data.nextCursor);
      setData((current) =>
        current === null
          ? nextPage
          : {
              ...nextPage,
              items: [...current.items, ...nextPage.items],
            },
      );
    } catch {
      setError('Older notifications could not be loaded. Retry the action.');
    } finally {
      setLoadingMore(false);
    }
  };

  return {
    state,
    data,
    error,
    busyId,
    loadingMore,
    markRead,
    markAllRead,
    loadMore,
    retryLoad: () => {
      setError(null);
      setState('loading');
      setRetry((value) => value + 1);
    },
  };
}

function formatCreatedAt(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: PRODUCT_TIME_ZONE,
      }).format(date);
}

function NotificationContent({ notification }: { readonly notification: NotificationDto }) {
  return (
    <span className={styles['notificationCopy']}>
      <strong>{notification.title}</strong>
      <span>{notification.body}</span>
      <time dateTime={notification.createdAt}>{formatCreatedAt(notification.createdAt)}</time>
    </span>
  );
}

export function notificationActionHref(
  notification: NotificationDto,
  studioRole: StudioRole,
): string | null {
  const action = notification.action;
  if (!action) {
    if (studioRole !== 'host' && studioRole !== 'venue') return null;
    // Older persisted partnership notifications can predate resource actions.
    // Their canonical type still identifies the correct review surface.
    if (notification.type === 'partnership.requested')
      return `/partner/${studioRole}/partners?view=requests`;
    // News about an event, such as "is live", names the event in its data.
    const eventId = notification.data['eventId'];
    return typeof eventId === 'string' && eventId
      ? `/partner/${studioRole}/events/${encodeURIComponent(eventId)}`
      : null;
  }
  const resourceId = encodeURIComponent(action.resourceId);
  if (action.resourceType === 'slot_request' && (studioRole === 'host' || studioRole === 'venue'))
    return `/partner/${studioRole}/slot-requests?request=${resourceId}`;
  if (action.resourceType === 'partnership' && (studioRole === 'host' || studioRole === 'venue'))
    return `/partner/${studioRole}/partners?view=requests`;
  if (action.resourceType === 'promoter_connection') {
    if (studioRole === 'promoter') return '/partner/promoter/partners?tab=incoming';
    return `/partner/${studioRole}/partners?tab=promoters&view=requests`;
  }
  return null;
}

export function ConnectedPartnerNotifications({
  organizationId,
  studioRole,
}: {
  readonly organizationId: string | null;
  readonly studioRole: StudioRole;
}) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const inbox = usePartnerInbox(organizationId, open, 20);
  const unreadCount = inbox.data?.unreadCount ?? 0;
  const items = inbox.data?.items ?? [];
  const visibleItems = filter === 'unread' ? items.filter((item) => !item.read) : items;

  const close = () => {
    setOpen(false);
    window.requestAnimationFrame(() => triggerRef.current?.focus());
  };

  useEffect(() => {
    if (!open) return;
    closeButtonRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!organizationId) {
    return (
      <button
        className={styles['notificationButton']}
        type="button"
        aria-label="Notifications unavailable"
        disabled
      >
        <NotificationIcon size={18} aria-hidden="true" />
      </button>
    );
  }

  const drawer = (
    <div className={styles['notificationOverlay']} role="presentation">
      <button
        type="button"
        className={styles['notificationScrim']}
        aria-label="Close notifications"
        tabIndex={-1}
        onClick={close}
      />
      <section
        className={styles['notificationDrawer']}
        id="partner-notifications-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="partner-notifications-title"
      >
        <header className={styles['notificationDrawerHeader']}>
          <div>
            <h2 id="partner-notifications-title">Notifications</h2>
            <p>
              {inbox.data === null
                ? 'Loading your inbox…'
                : unreadCount > 0
                  ? `${String(unreadCount)} unread`
                  : "You're all caught up."}
            </p>
          </div>
          <button
            ref={closeButtonRef}
            className={styles['notificationDrawerClose']}
            type="button"
            aria-label="Close notifications"
            onClick={close}
          >
            <CloseIcon size={18} aria-hidden="true" />
          </button>
        </header>
        <div className={styles['notificationDrawerToolbar']}>
          <div className={styles['notificationFilter']} role="group" aria-label="Filter">
            {(['all', 'unread'] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                className={filter === value ? styles['notificationFilterActive'] : undefined}
                onClick={() => {
                  setFilter(value);
                }}
              >
                {value === 'all' ? 'All' : 'Unread'}
              </button>
            ))}
          </div>
          <button
            className={styles['notificationMarkAll']}
            type="button"
            disabled={unreadCount === 0 || inbox.busyId !== null}
            onClick={() => {
              void inbox.markAllRead();
            }}
          >
            Mark all read
          </button>
        </div>
        {inbox.error ? (
          <p className={styles['notificationError']} role="alert">
            {inbox.error}
          </p>
        ) : null}
        <div className={styles['notificationDrawerBody']}>
          {inbox.data === null && (inbox.state === 'loading' || inbox.state === 'idle') ? (
            <div
              className={styles['notificationList']}
              role="status"
              aria-label="Loading notifications…"
            >
              {[0, 1, 2, 3].map((index) => (
                <div className={styles['notificationItem']} key={index} aria-hidden="true">
                  <div className={styles['notificationRow']}>
                    <div className="min-w-0 flex-1 space-y-2">
                      <Skeleton className="w-48" />
                      <Skeleton className="w-full max-w-sm" />
                      <Skeleton className="w-24" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : inbox.data === null && inbox.state === 'error' ? (
            <button
              className={styles['notificationLoadMore']}
              type="button"
              onClick={inbox.retryLoad}
            >
              Retry
            </button>
          ) : visibleItems.length ? (
            <ul className={styles['notificationList']}>
              {visibleItems.map((notification) => {
                const actionHref = notificationActionHref(notification, studioRole);
                return (
                  <li
                    className={styles['notificationItem']}
                    data-unread={!notification.read || undefined}
                    key={notification.id}
                  >
                    <span className={styles['notificationItemIcon']} aria-hidden="true">
                      <NotificationIcon size={16} />
                    </span>
                    <div className={styles['notificationItemMain']}>
                      <NotificationContent notification={notification} />
                      <div className={styles['notificationItemActions']}>
                        {actionHref ? (
                          <Link
                            href={actionHref}
                            onClick={() => {
                              if (!notification.read) void inbox.markRead(notification.id);
                              close();
                            }}
                          >
                            Open
                          </Link>
                        ) : null}
                        {!notification.read ? (
                          <button
                            type="button"
                            disabled={inbox.busyId !== null}
                            onClick={() => {
                              void inbox.markRead(notification.id);
                            }}
                            aria-label={`Mark ${notification.title} as read`}
                          >
                            Mark read
                          </button>
                        ) : null}
                      </div>
                    </div>
                    {!notification.read ? (
                      <span className={styles['notificationDot']} aria-hidden="true" />
                    ) : null}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className={styles['notificationEmpty']} role="status">
              {filter === 'unread' && items.length
                ? 'No unread notifications.'
                : 'No notifications yet.'}
            </p>
          )}
          {inbox.data?.pageInfo.hasNextPage && inbox.data.nextCursor ? (
            <button
              className={styles['notificationLoadMore']}
              type="button"
              disabled={inbox.loadingMore}
              onClick={() => {
                void inbox.loadMore();
              }}
            >
              {inbox.loadingMore ? 'Loading…' : 'Load older notifications'}
            </button>
          ) : null}
        </div>
      </section>
    </div>
  );

  return (
    <div className={styles['notificationRoot']}>
      <button
        ref={triggerRef}
        className={styles['notificationButton']}
        type="button"
        aria-label={unreadCount ? `Notifications, ${String(unreadCount)} unread` : 'Notifications'}
        aria-expanded={open}
        aria-controls="partner-notifications-panel"
        onClick={() => {
          setOpen((value) => !value);
        }}
      >
        <NotificationIcon size={18} aria-hidden="true" />
        {unreadCount > 0 ? (
          <span
            className={styles['notificationUnreadDot']}
            aria-label={`${String(unreadCount)} unread notifications`}
          />
        ) : null}
      </button>
      {/* Portal into <body>: the topbar's backdrop-filter would otherwise become
          the fixed drawer's containing block. `open` is only set by a click, so
          this never runs during SSR. */}
      {open ? createPortal(drawer, document.body) : null}
    </div>
  );
}
