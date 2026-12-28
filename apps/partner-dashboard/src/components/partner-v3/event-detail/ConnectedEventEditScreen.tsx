'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { PRODUCT_TIME_ZONE } from '@c1rcle/contracts';
import { CloseIcon } from '@c1rcle/icons';

import { ThemedSelect } from '@/components/partner-v3/ThemedSelect';
import { describeApiError } from '@/lib/api/describe-error';
import {
  EVENT_NOT_EDITABLE_FALLBACK,
  isEventNotEditableError,
} from '@/lib/events/event-not-editable-error';
import {
  isoInstantToProductLocalInput,
  productLocalInputToIsoInstant,
} from '@/lib/events/event-time';
import {
  updatePartnerEventDetails,
  updatePartnerEventTicketLimit,
  resubmitExternalVenue,
  loadExternalVenueContact,
} from '@/lib/events/venue-event-repository';
import { loadSlotRequestsData } from '@/lib/slot-requests/slot-request-repository';

import { isCancellable } from './event-cancellable';
import styles from './event-edit-dialog.module.css';

import type { EventEntryRulesDto, EventOperationsDto, TicketTierDto } from '@c1rcle/contracts';
import type { ReactNode, SyntheticEvent } from 'react';

interface Draft {
  readonly title: string;
  readonly summary: string;
  readonly description: string;
  readonly visibilityMode: 'public' | 'unlisted' | 'code' | 'invited';
  readonly addressDisclosure: 'public' | 'after_grant' | 'hidden';
  readonly entryRules: EventEntryRulesDto;
  readonly refundPolicy: NonNullable<EventOperationsDto['refundPolicy']>;
}

const FORM_ID = 'event-edit-form';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

const emptyEntryRules: EventEntryRulesDto = {
  doorsOpenAt: null,
  lastEntryAt: null,
  reentryAllowed: null,
  minimumAge: null,
  idRequired: null,
  accessibilityNotes: null,
  dressCode: null,
  alcoholPolicy: null,
  prohibitedItems: [],
  supportDetails: null,
};

function formatAcceptedSlot(request: {
  readonly slotStartTime?: string | undefined;
  readonly slotEndTime?: string | undefined;
  readonly timezone?: string | undefined;
}): string {
  if (!request.slotStartTime || !request.slotEndTime) return 'Time unavailable';
  const start = new Date(request.slotStartTime);
  const end = new Date(request.slotEndTime);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 'Time unavailable';

  try {
    const formatDate = new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'medium',
      timeZone: PRODUCT_TIME_ZONE,
    });
    const date = formatDate.format(start);
    const endDate = formatDate.format(end);
    const formatTime = new Intl.DateTimeFormat('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: PRODUCT_TIME_ZONE,
      timeZoneName: 'short',
    });
    const endLabel =
      endDate === date ? formatTime.format(end) : `${endDate} ${formatTime.format(end)}`;
    return `${date} · ${formatTime.format(start)} – ${endLabel}`;
  } catch {
    return 'Time unavailable';
  }
}

export function ConnectedEventEditScreen({
  event,
  organizationId,
  studio,
  ticketTiers = [],
}: {
  readonly event: EventOperationsDto;
  readonly organizationId: string;
  readonly studio: 'host' | 'venue';
  readonly ticketTiers?: readonly TicketTierDto[];
}) {
  const [draft, setDraft] = useState<Draft>({
    title: event.title,
    summary: event.summary,
    description: event.description,
    visibilityMode: event.visibilityMode,
    addressDisclosure: event.addressDisclosure,
    entryRules: { ...(event.entryRules ?? emptyEntryRules), reentryAllowed: false },
    refundPolicy: event.refundPolicy ?? { kind: 'organizer_reviewed' },
  });
  const [savedDraft, setSavedDraft] = useState(draft);
  const [version, setVersion] = useState(event.version);
  const [slotRequests, setSlotRequests] = useState<
    Awaited<ReturnType<typeof loadSlotRequestsData>>['requests']
  >([]);
  const [slotRequestsError, setSlotRequestsError] = useState<string | null>(null);
  const [tiers, setTiers] = useState(ticketTiers);
  const [tierLimitInputs, setTierLimitInputs] = useState<Record<string, string>>({});
  const [tierQuantityInputs, setTierQuantityInputs] = useState<Record<string, string>>({});
  const [tierPriceInputs, setTierPriceInputs] = useState<Record<string, string>>({});
  const [tierLimitErrors, setTierLimitErrors] = useState<Record<string, string>>({});
  const [savingTierId, setSavingTierId] = useState<string | null>(null);
  const tierLimitIntentKeys = useRef(new Map<string, { value: string; key: string }>());
  const [slotRequestId, setSlotRequestId] = useState('');
  const [scheduleStartAt, setScheduleStartAt] = useState(
    isoInstantToProductLocalInput(event.startAt),
  );
  const [scheduleEndAt, setScheduleEndAt] = useState(
    event.endAt ? isoInstantToProductLocalInput(event.endAt) : '',
  );
  const [saving, setSaving] = useState(false);
  const [resubmittingLocation, setResubmittingLocation] = useState(false);
  const [externalContact, setExternalContact] = useState({ managerName: '', phone: '', email: '' });
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Set when the event was cancelled or archived while this editor was open. */
  const [lockedMessage, setLockedMessage] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const router = useRouter();
  const detailHref = `/partner/${studio}/events/${encodeURIComponent(event.id)}`;

  const close = useCallback(() => {
    router.push(detailHref);
  }, [router, detailHref]);

  /**
   * Returns true when the failure means the event can no longer be edited. In
   * that case edit mode closes, the backend's message is shown, and the route
   * reloads the event. The save is never retried.
   */
  const lockIfNotEditable = async (caught: unknown): Promise<boolean> => {
    if (!(await isEventNotEditableError(caught, organizationId, event.id))) return false;
    setLockedMessage(describeApiError(caught, EVENT_NOT_EDITABLE_FALLBACK));
    setError(null);
    setMessage(null);
    router.refresh();
    return true;
  };

  // Render into <body> once on the client so the workspace's blur layers
  // cannot become the dialog's containing block.
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();
    const onKeyDown = (keyEvent: KeyboardEvent) => {
      if (keyEvent.defaultPrevented) return;
      if (keyEvent.key === 'Escape') {
        close();
        return;
      }
      if (keyEvent.key !== 'Tab' || !panelRef.current) return;
      const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      const first = items[0];
      const last = items.at(-1);
      if (!first || !last) return;
      const active = document.activeElement;
      if (keyEvent.shiftKey && (active === first || active === panelRef.current)) {
        keyEvent.preventDefault();
        last.focus();
      } else if (!keyEvent.shiftKey && active === last) {
        keyEvent.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [mounted, close]);

  useEffect(() => {
    if (studio !== 'host') return;
    let active = true;
    loadSlotRequestsData('outgoing')
      .then((result) => {
        if (active)
          setSlotRequests(result.requests.filter((request) => request.eventId === event.id));
      })
      .catch((caught: unknown) => {
        if (active) setSlotRequestsError(describeApiError(caught, 'Slot requests unavailable.'));
      });
    return () => {
      active = false;
    };
  }, [event.id, studio]);

  useEffect(() => {
    if (studio !== 'host' || event.externalVenueReviewStatus !== 'rejected') return;
    let active = true;
    loadExternalVenueContact(organizationId, event.id)
      .then((contact) => {
        if (active) setExternalContact({ ...contact, email: contact.email ?? '' });
      })
      .catch((caught: unknown) => {
        if (active) setError(describeApiError(caught, 'External venue contact is unavailable.'));
      });
    return () => {
      active = false;
    };
  }, [event.externalVenueReviewStatus, event.id, organizationId, studio]);

  const hasChanges =
    draft.title !== savedDraft.title ||
    draft.summary !== savedDraft.summary ||
    draft.description !== savedDraft.description ||
    draft.visibilityMode !== savedDraft.visibilityMode ||
    draft.addressDisclosure !== savedDraft.addressDisclosure ||
    JSON.stringify(draft.entryRules) !== JSON.stringify(savedDraft.entryRules) ||
    JSON.stringify(draft.refundPolicy) !== JSON.stringify(savedDraft.refundPolicy) ||
    slotRequestId !== '';

  const update = (changes: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...changes }));
    setMessage(null);
    setError(null);
  };

  const submit = async (form: SyntheticEvent<HTMLFormElement>) => {
    form.preventDefault();
    const title = draft.title.trim();
    if (!title) {
      setError('Enter an event title.');
      setMessage(null);
      return;
    }
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const selectedSlot = slotRequests.find(
        (request) => request.id === slotRequestId && request.status === 'approved',
      );
      if (slotRequestId && !selectedSlot?.venueId) {
        setError('Choose an accepted Venue slot with a confirmed Venue before saving.');
        setSaving(false);
        return;
      }
      const scheduleStartAtIso = productLocalInputToIsoInstant(scheduleStartAt);
      const scheduleEndAtIso = productLocalInputToIsoInstant(scheduleEndAt);
      if (selectedSlot && (!scheduleStartAtIso || !scheduleEndAtIso)) {
        setError('Enter a valid start and end time in IST.');
        setSaving(false);
        return;
      }
      const updated = await updatePartnerEventDetails(organizationId, event.id, version, {
        title,
        summary: draft.summary.trim(),
        description: draft.description.trim(),
        visibilityMode: draft.visibilityMode,
        addressDisclosure: draft.addressDisclosure,
        entryRules: draft.entryRules,
        ...(JSON.stringify(draft.refundPolicy) !== JSON.stringify(savedDraft.refundPolicy)
          ? { refundPolicy: draft.refundPolicy }
          : {}),
        ...(selectedSlot && scheduleStartAtIso && scheduleEndAtIso
          ? {
              venueId: selectedSlot.venueId,
              slotRequestId: selectedSlot.id,
              startAt: scheduleStartAtIso,
              endAt: scheduleEndAtIso,
            }
          : {}),
      });
      const nextDraft = {
        title: updated.title,
        summary: updated.summary,
        description: updated.description,
        visibilityMode: updated.visibilityMode,
        addressDisclosure: updated.addressDisclosure,
        entryRules: updated.entryRules ?? emptyEntryRules,
        refundPolicy: updated.refundPolicy ?? { kind: 'organizer_reviewed' as const },
      };
      setDraft(nextDraft);
      setSavedDraft(nextDraft);
      setVersion(updated.version);
      setSlotRequestId('');
      setScheduleStartAt(isoInstantToProductLocalInput(updated.startAt));
      setScheduleEndAt(updated.endAt ? isoInstantToProductLocalInput(updated.endAt) : '');
      setMessage('Event details saved.');
      close();
      router.refresh();
    } catch (caught) {
      if (await lockIfNotEditable(caught)) return;
      setError(describeApiError(caught, 'The event details could not be saved.'));
    } finally {
      setSaving(false);
    }
  };

  const resubmitLocation = async () => {
    const location = event.externalLocation;
    if (!location) return;
    setResubmittingLocation(true);
    setError(null);
    setMessage(null);
    try {
      const updated = await resubmitExternalVenue(organizationId, event.id, {
        name: location.name,
        address: location.address ?? '',
        ...(location.city ? { city: location.city } : {}),
        ...(location.region ? { region: location.region } : {}),
        ...(location.postalCode ? { postalCode: location.postalCode } : {}),
        ...(location.country ? { country: location.country } : {}),
        ...(location.mapUrl ? { mapUrl: location.mapUrl } : {}),
        contact: {
          managerName: externalContact.managerName,
          phone: externalContact.phone,
          ...(externalContact.email.trim() ? { email: externalContact.email.trim() } : {}),
        },
      });
      setVersion(updated.version);
      setMessage('External venue details resubmitted for C1RCLE review.');
    } catch (caught) {
      if (await lockIfNotEditable(caught)) return;
      setError(describeApiError(caught, 'The external venue request could not be resubmitted.'));
    } finally {
      setResubmittingLocation(false);
    }
  };

  const saveTierLimit = async (tier: TicketTierDto) => {
    const value = Number(
      tierLimitInputs[tier.id] ?? String(tier.maxPerOrder ?? (tier.accessType === 'RSVP' ? 1 : 10)),
    );
    if (!Number.isInteger(value) || value < 1 || value > 10) {
      setTierLimitErrors((current) => ({
        ...current,
        [tier.id]: 'Choose a whole number from 1 to 10.',
      }));
      return;
    }
    if (tier.accessType === 'RSVP' && value !== 1) {
      setTierLimitErrors((current) => ({
        ...current,
        [tier.id]: 'Free RSVP is limited to one per order.',
      }));
      return;
    }

    const quantity = Number(tierQuantityInputs[tier.id] ?? tier.quantity);
    const priceInput = tierPriceInputs[tier.id] ?? String(tier.priceInPaise / 100);
    const priceInPaise = Math.round(Number(priceInput) * 100);
    if (
      !Number.isSafeInteger(quantity) ||
      quantity < 0 ||
      (tier.accessType !== 'RSVP' &&
        (!/^\d+(\.\d{1,2})?$/.test(priceInput) ||
          !Number.isSafeInteger(priceInPaise) ||
          priceInPaise <= 0))
    ) {
      setTierLimitErrors((current) => ({
        ...current,
        [tier.id]: 'Enter a whole inventory quantity and a positive price with up to two decimals.',
      }));
      return;
    }
    const changes = {
      ...(tier.maxPerOrder === value ? {} : { maxPerOrder: value }),
      ...(tier.quantity === quantity ? {} : { quantity }),
      ...(tier.accessType === 'RSVP' || tier.priceInPaise === priceInPaise ? {} : { priceInPaise }),
    };
    const intent = JSON.stringify(changes);
    const pending = tierLimitIntentKeys.current.get(tier.id);
    const idempotencyKey = pending?.value === intent ? pending.key : crypto.randomUUID();
    tierLimitIntentKeys.current.set(tier.id, { value: intent, key: idempotencyKey });
    setSavingTierId(tier.id);
    setTierLimitErrors((current) => ({ ...current, [tier.id]: '' }));
    setMessage(null);
    try {
      const updated = await updatePartnerEventTicketLimit(
        organizationId,
        event.id,
        tier.id,
        tier.version,
        changes,
        idempotencyKey,
      );
      setTiers((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setTierLimitInputs((current) => ({
        ...current,
        [tier.id]: String(updated.maxPerOrder ?? ''),
      }));
      setTierQuantityInputs((current) => ({ ...current, [tier.id]: String(updated.quantity) }));
      setTierPriceInputs((current) => ({
        ...current,
        [tier.id]: String(updated.priceInPaise / 100),
      }));
      tierLimitIntentKeys.current.delete(tier.id);
      router.refresh();
      setMessage(
        changes.quantity !== undefined || changes.priceInPaise !== undefined
          ? `${tier.name} ticket settings saved.`
          : `${tier.name} per-order limit saved.`,
      );
    } catch (caught) {
      if (await lockIfNotEditable(caught)) return;
      setTierLimitErrors((current) => ({
        ...current,
        [tier.id]: describeApiError(caught, 'The ticket limit could not be saved.'),
      }));
    } finally {
      setSavingTierId(null);
    }
  };

  const visibilityHint =
    draft.visibilityMode === 'unlisted'
      ? 'Hidden from discovery. Anyone with the link can view and share event details.'
      : draft.visibilityMode === 'code' || draft.visibilityMode === 'invited'
        ? 'Only guests you give access to can see the details and buy tickets. Set up access codes or invites from the Access tab.'
        : 'Anyone can find this event in C1RCLE discovery.';

  if (!mounted) return null;

  if (lockedMessage !== null) {
    return createPortal(
      <div className={styles['root']} role="presentation">
        <button
          type="button"
          tabIndex={-1}
          className={styles['scrim']}
          aria-label="Close edit event details"
          onClick={close}
        />
        <section
          ref={panelRef}
          tabIndex={-1}
          className={styles['panel']}
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-edit-title"
        >
          <header className={styles['header']}>
            <div className={styles['headerText']}>
              <span className={styles['kicker']}>Edit event</span>
              <h1 id="event-edit-title" className={styles['title']}>
                This event can&apos;t be edited
              </h1>
              <p className={styles['subtitle']}>{savedDraft.title}</p>
            </div>
            <button
              type="button"
              className={styles['closeButton']}
              aria-label="Close edit event details"
              onClick={close}
            >
              <CloseIcon size={16} aria-hidden="true" />
            </button>
          </header>
          <div className={styles['body']}>
            <p role="alert" className={styles['error']}>
              {lockedMessage}
            </p>
          </div>
          <footer className={styles['footer']}>
            <div className={styles['footerStatus']}>Your unsaved changes were not applied.</div>
            <div className={styles['footerActions']}>
              <Link href={detailHref} className={styles['primaryButton']}>
                Back to event
              </Link>
            </div>
          </footer>
        </section>
      </div>,
      document.body,
    );
  }

  return createPortal(
    <div className={styles['root']} role="presentation">
      <button
        type="button"
        tabIndex={-1}
        className={styles['scrim']}
        aria-label="Close edit event details"
        onClick={close}
      />
      <section
        ref={panelRef}
        tabIndex={-1}
        className={styles['panel']}
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-edit-title"
      >
        <header className={styles['header']}>
          <div className={styles['headerText']}>
            <span className={styles['kicker']}>Edit event</span>
            <h1 id="event-edit-title" className={styles['title']}>
              Edit event details
            </h1>
            <p className={styles['subtitle']}>{savedDraft.title}</p>
          </div>
          <button
            type="button"
            className={styles['closeButton']}
            aria-label="Close edit event details"
            onClick={close}
          >
            <CloseIcon size={16} aria-hidden="true" />
          </button>
        </header>

        <div className={styles['body']}>
          {studio === 'host' &&
          event.externalVenueReviewStatus === 'rejected' &&
          event.externalLocation ? (
            <section aria-labelledby="external-location-resubmit" className={styles['callout']}>
              <div>
                <h2 id="external-location-resubmit">Resubmit external venue</h2>
                <p>
                  C1RCLE asked for changes to {event.externalLocation.name}. Re-enter the venue
                  manager&apos;s contact (kept private) and send it for review again.
                </p>
              </div>
              <div className={styles['grid2']}>
                <Field id="external-manager-name" label="Manager name">
                  <input
                    id="external-manager-name"
                    className={styles['input']}
                    placeholder="e.g. Rahul Sharma"
                    value={externalContact.managerName}
                    onChange={(e) => {
                      setExternalContact((v) => ({ ...v, managerName: e.target.value }));
                    }}
                  />
                </Field>
                <Field id="external-manager-phone" label="Manager phone">
                  <input
                    id="external-manager-phone"
                    className={styles['input']}
                    type="tel"
                    placeholder="e.g. +91 98765 43210"
                    value={externalContact.phone}
                    onChange={(e) => {
                      setExternalContact((v) => ({ ...v, phone: e.target.value }));
                    }}
                  />
                </Field>
                <Field
                  id="external-manager-email"
                  label="Manager email (optional)"
                  className={styles['span2']}
                >
                  <input
                    id="external-manager-email"
                    type="email"
                    className={styles['input']}
                    placeholder="e.g. manager@venue.com"
                    value={externalContact.email}
                    onChange={(e) => {
                      setExternalContact((v) => ({ ...v, email: e.target.value }));
                    }}
                  />
                </Field>
              </div>
              <div>
                <button
                  className={styles['button']}
                  type="button"
                  disabled={
                    resubmittingLocation ||
                    !externalContact.managerName.trim() ||
                    !externalContact.phone.trim()
                  }
                  onClick={() => void resubmitLocation()}
                >
                  {resubmittingLocation ? 'Submitting…' : 'Resubmit for review'}
                </button>
              </div>
            </section>
          ) : null}

          <form id={FORM_ID} className={styles['form']} onSubmit={(form) => void submit(form)}>
            <section className={styles['section']} aria-labelledby="event-edit-basics">
              <SectionHeader id="event-edit-basics" title="Basics">
                The name and description guests see on the event page.
              </SectionHeader>
              <Field id="event-edit-title-input" label="Event title">
                <input
                  id="event-edit-title-input"
                  className={styles['input']}
                  placeholder="e.g. Saturday Night Live: Techno Edition"
                  value={draft.title}
                  maxLength={200}
                  required
                  onChange={(change) => {
                    update({ title: change.target.value });
                  }}
                />
              </Field>
              <Field
                id="event-edit-summary"
                label="Short summary"
                hint="One or two lines shown first, before the full description."
              >
                <textarea
                  id="event-edit-summary"
                  aria-describedby="event-edit-summary-hint"
                  className={styles['textarea']}
                  placeholder="e.g. An all-night techno session with three resident DJs"
                  value={draft.summary}
                  maxLength={1000}
                  rows={2}
                  onChange={(change) => {
                    update({ summary: change.target.value });
                  }}
                />
              </Field>
              <Field id="event-edit-description" label="Event description">
                <textarea
                  id="event-edit-description"
                  className={styles['textarea']}
                  placeholder="Describe the lineup, music, vibe and anything guests should know"
                  value={draft.description}
                  maxLength={20_000}
                  rows={6}
                  onChange={(change) => {
                    update({ description: change.target.value });
                  }}
                />
              </Field>
            </section>

            <section className={styles['section']} aria-labelledby="event-edit-privacy">
              <SectionHeader id="event-edit-privacy" title="Visibility">
                Decide who can find this event and when they see the address.
              </SectionHeader>
              <div className={styles['grid2']}>
                <Field
                  id="event-edit-visibility"
                  label="Who can find this event?"
                  hint={visibilityHint}
                >
                  <ThemedSelect
                    id="event-edit-visibility"
                    aria-describedby="event-edit-visibility-hint"
                    value={draft.visibilityMode}
                    onChange={(visibilityMode) => {
                      update({ visibilityMode });
                    }}
                    options={[
                      { value: 'public', label: 'Public · listed in discovery' },
                      { value: 'unlisted', label: 'Unlisted · direct link only' },
                      { value: 'code', label: 'Private · access code required' },
                      { value: 'invited', label: 'Private · named invitation required' },
                    ]}
                  />
                </Field>
                <Field
                  id="event-edit-address-disclosure"
                  label="Full venue address"
                  hint="For private events, keep the address hidden or show it only after access is granted."
                >
                  <ThemedSelect
                    id="event-edit-address-disclosure"
                    aria-describedby="event-edit-address-disclosure-hint"
                    value={draft.addressDisclosure}
                    onChange={(addressDisclosure) => {
                      update({ addressDisclosure });
                    }}
                    options={[
                      { value: 'public', label: 'Visible on event detail' },
                      { value: 'after_grant', label: 'After private event access is granted' },
                      { value: 'hidden', label: 'Hidden' },
                    ]}
                  />
                </Field>
              </div>
            </section>

            {studio === 'host' ? (
              <section className={styles['section']} aria-labelledby="event-edit-schedule">
                <SectionHeader id="event-edit-schedule" title="Change date or venue">
                  To move this event, pick a time slot a Venue has already approved.
                </SectionHeader>
                <Field id="event-edit-slot-request" label="Accepted Venue slot request">
                  <ThemedSelect
                    id="event-edit-slot-request"
                    value={slotRequestId}
                    onChange={(nextId) => {
                      const request = slotRequests.find((item) => item.id === nextId);
                      setSlotRequestId(nextId);
                      if (request?.slotStartTime)
                        setScheduleStartAt(isoInstantToProductLocalInput(request.slotStartTime));
                      if (request?.slotEndTime)
                        setScheduleEndAt(isoInstantToProductLocalInput(request.slotEndTime));
                    }}
                    options={[
                      { value: '', label: 'Keep current date and venue' },
                      ...slotRequests
                        .filter((request) => request.status === 'approved')
                        .map((request) => ({
                          value: request.id,
                          label: `${request.partnerName.trim() || 'Venue'} · ${formatAcceptedSlot(request)}`,
                        })),
                    ]}
                  />
                </Field>
                {slotRequestId ? (
                  <div className={styles['grid2']}>
                    <Field
                      id="event-edit-start"
                      label="Event start (IST)"
                      hint="Must stay inside the approved slot."
                    >
                      <input
                        id="event-edit-start"
                        aria-describedby="event-edit-start-hint"
                        type="datetime-local"
                        className={styles['input']}
                        value={scheduleStartAt}
                        onChange={(change) => {
                          setScheduleStartAt(change.target.value);
                        }}
                      />
                    </Field>
                    <Field id="event-edit-end" label="Event end (IST)">
                      <input
                        id="event-edit-end"
                        type="datetime-local"
                        className={styles['input']}
                        value={scheduleEndAt}
                        onChange={(change) => {
                          setScheduleEndAt(change.target.value);
                        }}
                      />
                    </Field>
                  </div>
                ) : null}
                {slotRequestsError ? (
                  <p role="alert" className={styles['error']}>
                    {slotRequestsError}
                  </p>
                ) : null}
                <div>
                  <Link
                    href={`/partner/host/calendar?event=${encodeURIComponent(event.id)}`}
                    className={[styles['button'], styles['smallButton']].join(' ')}
                  >
                    Request another Venue slot
                  </Link>
                </div>
              </section>
            ) : null}

            <section className={styles['section']} aria-labelledby="event-edit-entry">
              <SectionHeader id="event-edit-entry" title="Entry rules">
                Shown to guests before they arrive. Leave a field blank if the Venue hasn&apos;t
                confirmed it yet.
              </SectionHeader>
              <div className={styles['grid2']}>
                <Field id="event-edit-doors-open" label="Doors open (IST)">
                  <input
                    id="event-edit-doors-open"
                    type="datetime-local"
                    className={styles['input']}
                    value={isoInstantToProductLocalInput(draft.entryRules.doorsOpenAt ?? '')}
                    onChange={(change) => {
                      const value = change.target.value
                        ? productLocalInputToIsoInstant(change.target.value)
                        : null;
                      update({ entryRules: { ...draft.entryRules, doorsOpenAt: value } });
                    }}
                  />
                </Field>
                <Field id="event-edit-last-entry" label="Last entry (IST)">
                  <input
                    id="event-edit-last-entry"
                    type="datetime-local"
                    className={styles['input']}
                    value={isoInstantToProductLocalInput(draft.entryRules.lastEntryAt ?? '')}
                    onChange={(change) => {
                      const value = change.target.value
                        ? productLocalInputToIsoInstant(change.target.value)
                        : null;
                      update({ entryRules: { ...draft.entryRules, lastEntryAt: value } });
                    }}
                  />
                </Field>
                <Field
                  id="event-edit-minimum-age"
                  label="Minimum age"
                  hint="Leave blank for no age limit."
                >
                  <input
                    id="event-edit-minimum-age"
                    aria-describedby="event-edit-minimum-age-hint"
                    type="number"
                    min={0}
                    max={100}
                    className={styles['input']}
                    placeholder="e.g. 21"
                    value={draft.entryRules.minimumAge ?? ''}
                    onChange={(change) => {
                      update({
                        entryRules: {
                          ...draft.entryRules,
                          minimumAge:
                            change.target.value === '' ? null : Number(change.target.value),
                        },
                      });
                    }}
                  />
                </Field>
                <Field id="event-edit-id-required" label="Photo ID requirement">
                  <ThemedSelect
                    id="event-edit-id-required"
                    value={
                      draft.entryRules.idRequired === null
                        ? ''
                        : String(draft.entryRules.idRequired)
                    }
                    onChange={(next) => {
                      update({
                        entryRules: {
                          ...draft.entryRules,
                          idRequired: next === '' ? null : next === 'true',
                        },
                      });
                    }}
                    options={[
                      { value: '', label: 'Not specified' },
                      { value: 'true', label: 'Required' },
                      { value: 'false', label: 'Not required' },
                    ]}
                  />
                </Field>
                <Field
                  id="event-edit-reentry"
                  label="Re-entry"
                  hint="Guests can't re-enter once they leave."
                >
                  <ThemedSelect
                    id="event-edit-reentry"
                    aria-describedby="event-edit-reentry-hint"
                    disabled
                    value="false"
                    onChange={() => undefined}
                    options={[{ value: 'false', label: 'Not allowed' }]}
                  />
                </Field>
                <Field id="event-edit-dress-code" label="Dress code">
                  <input
                    id="event-edit-dress-code"
                    className={styles['input']}
                    maxLength={500}
                    placeholder="e.g. Smart casual, no shorts"
                    value={draft.entryRules.dressCode ?? ''}
                    onChange={(change) => {
                      update({
                        entryRules: { ...draft.entryRules, dressCode: change.target.value || null },
                      });
                    }}
                  />
                </Field>
                <Field
                  id="event-edit-prohibited"
                  label="Prohibited items (one per line)"
                  className={styles['span2']}
                >
                  <textarea
                    id="event-edit-prohibited"
                    className={styles['textarea']}
                    maxLength={5000}
                    rows={3}
                    placeholder={'e.g.\nOutside food and drinks\nProfessional cameras'}
                    value={draft.entryRules.prohibitedItems.join('\n')}
                    onChange={(change) => {
                      update({
                        entryRules: {
                          ...draft.entryRules,
                          prohibitedItems: change.target.value
                            .split('\n')
                            .map((item) => item.trim())
                            .filter(Boolean)
                            .slice(0, 50),
                        },
                      });
                    }}
                  />
                </Field>
                <Field id="event-edit-alcohol" label="Alcohol policy">
                  <textarea
                    id="event-edit-alcohol"
                    className={styles['textarea']}
                    maxLength={1000}
                    rows={2}
                    placeholder="e.g. Served to guests 25+ only, ID checked at the bar"
                    value={draft.entryRules.alcoholPolicy ?? ''}
                    onChange={(change) => {
                      update({
                        entryRules: {
                          ...draft.entryRules,
                          alcoholPolicy: change.target.value || null,
                        },
                      });
                    }}
                  />
                </Field>
                <Field id="event-edit-accessibility" label="Accessibility information">
                  <textarea
                    id="event-edit-accessibility"
                    className={styles['textarea']}
                    maxLength={2000}
                    rows={2}
                    placeholder="e.g. Step-free entrance and restrooms on the ground floor"
                    value={draft.entryRules.accessibilityNotes ?? ''}
                    onChange={(change) => {
                      update({
                        entryRules: {
                          ...draft.entryRules,
                          accessibilityNotes: change.target.value || null,
                        },
                      });
                    }}
                  />
                </Field>
                <Field
                  id="event-edit-support"
                  label="Guest support contact"
                  hint="Where guests can reach you on the day."
                  className={styles['span2']}
                >
                  <input
                    id="event-edit-support"
                    aria-describedby="event-edit-support-hint"
                    className={styles['input']}
                    maxLength={500}
                    placeholder="e.g. Call +91 98765 43210 or email help@venue.com"
                    value={draft.entryRules.supportDetails ?? ''}
                    onChange={(change) => {
                      update({
                        entryRules: {
                          ...draft.entryRules,
                          supportDetails: change.target.value || null,
                        },
                      });
                    }}
                  />
                </Field>
              </div>
            </section>

            <section className={styles['section']} aria-labelledby="event-edit-refunds">
              <SectionHeader id="event-edit-refunds" title="Refunds">
                Choose when guests can ask for a refund. You review every request. Nothing is
                refunded automatically.
              </SectionHeader>
              <div className={styles['grid2']}>
                <Field id="event-refund-policy" label="Refund request policy">
                  <ThemedSelect
                    id="event-refund-policy"
                    value={draft.refundPolicy.kind}
                    onChange={(kind) => {
                      update({
                        refundPolicy:
                          kind === 'until_cutoff'
                            ? { kind, cutoffAt: '' }
                            : { kind: kind === 'no_refunds' ? 'no_refunds' : 'organizer_reviewed' },
                      });
                    }}
                    options={[
                      { value: 'organizer_reviewed', label: 'Organizer-reviewed requests' },
                      { value: 'until_cutoff', label: 'Requests until a deadline' },
                      { value: 'no_refunds', label: 'No refund requests' },
                    ]}
                  />
                </Field>
                {draft.refundPolicy.kind === 'until_cutoff' ? (
                  <Field id="event-refund-cutoff" label="Refund request deadline (IST)">
                    <input
                      id="event-refund-cutoff"
                      type="datetime-local"
                      required
                      className={styles['input']}
                      value={isoInstantToProductLocalInput(draft.refundPolicy.cutoffAt)}
                      onChange={(change) => {
                        update({
                          refundPolicy: {
                            kind: 'until_cutoff',
                            cutoffAt: productLocalInputToIsoInstant(change.target.value) ?? '',
                          },
                        });
                      }}
                    />
                  </Field>
                ) : null}
              </div>
              <p className={styles['note']}>
                Whatever you choose, guests can still request a refund if the event is cancelled,
                postponed or changes in a big way.
              </p>
            </section>
          </form>

          {studio === 'host' ? (
            <section className={styles['section']} aria-labelledby="event-ticket-limits-title">
              <SectionHeader id="event-ticket-limits-title" title="Tickets">
                Each ticket type is saved on its own with its Save button. A new price applies only
                to new purchases, and stock can&apos;t go below tickets already sold or on hold.
              </SectionHeader>
              <div className={styles['tierList']}>
                {tiers.map((tier) => {
                  const value =
                    tierLimitInputs[tier.id] ??
                    String(tier.maxPerOrder ?? (tier.accessType === 'RSVP' ? 1 : 10));
                  const parsedValue = Number(value);
                  const valid =
                    Number.isInteger(parsedValue) && parsedValue >= 1 && parsedValue <= 10;
                  const quantityValue = tierQuantityInputs[tier.id] ?? String(tier.quantity);
                  const priceValue = tierPriceInputs[tier.id] ?? String(tier.priceInPaise / 100);
                  const quantityChanged = Number(quantityValue) !== tier.quantity;
                  const priceChanged =
                    tier.accessType !== 'RSVP' &&
                    Math.round(Number(priceValue) * 100) !== tier.priceInPaise;
                  const changed =
                    valid && (tier.maxPerOrder !== parsedValue || quantityChanged || priceChanged);
                  return (
                    <div key={tier.id} className={styles['tier']}>
                      <div className={styles['tierHead']}>
                        <div>
                          <div className={styles['tierName']}>{tier.name}</div>
                          <div className={styles['tierMeta']}>
                            {tier.accessType === 'RSVP'
                              ? 'Free RSVP · 1 per order'
                              : `₹${(tier.priceInPaise / 100).toLocaleString('en-IN')} paid ticket`}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={savingTierId !== null || !valid || !changed}
                          onClick={() => void saveTierLimit(tier)}
                          className={[
                            changed ? styles['primaryButton'] : styles['button'],
                            styles['smallButton'],
                          ].join(' ')}
                        >
                          {savingTierId === tier.id
                            ? 'Saving…'
                            : changed
                              ? quantityChanged || priceChanged
                                ? 'Save ticket settings'
                                : 'Save limit'
                              : 'Saved'}
                        </button>
                      </div>
                      <div className={styles['tierFields']}>
                        <label className={styles['field']}>
                          <span className={styles['label']}>Total tickets</span>
                          <input
                            aria-label={`${tier.name} total inventory`}
                            type="number"
                            min="0"
                            step="1"
                            value={quantityValue}
                            onChange={(change) => {
                              setTierQuantityInputs((current) => ({
                                ...current,
                                [tier.id]: change.target.value,
                              }));
                            }}
                            className={styles['input']}
                          />
                        </label>
                        {tier.accessType !== 'RSVP' ? (
                          <label className={styles['field']}>
                            <span className={styles['label']}>Price for new buyers (₹)</span>
                            <input
                              aria-label={`${tier.name} future price`}
                              type="number"
                              min="0.01"
                              step="0.01"
                              value={priceValue}
                              onChange={(change) => {
                                setTierPriceInputs((current) => ({
                                  ...current,
                                  [tier.id]: change.target.value,
                                }));
                              }}
                              className={styles['input']}
                            />
                          </label>
                        ) : null}
                        <label className={styles['field']}>
                          <span className={styles['label']}>Max per order (1–10)</span>
                          <input
                            aria-label={`${tier.name} maximum per order`}
                            type="number"
                            min="1"
                            max="10"
                            step="1"
                            value={value}
                            disabled={tier.accessType === 'RSVP'}
                            onChange={(change) => {
                              setTierLimitInputs((current) => ({
                                ...current,
                                [tier.id]: change.target.value,
                              }));
                              setTierLimitErrors((current) => ({ ...current, [tier.id]: '' }));
                            }}
                            className={styles['input']}
                          />
                        </label>
                      </div>
                      {tierLimitErrors[tier.id] ? (
                        <p role="alert" className={styles['error']}>
                          {tierLimitErrors[tier.id]}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
                {!tiers.length ? <p className={styles['hint']}>No ticket types found.</p> : null}
              </div>
            </section>
          ) : null}
        </div>

        <footer className={styles['footer']}>
          <div className={styles['footerStatus']}>
            {error ? (
              <p role="alert" className={styles['error']}>
                {error}
              </p>
            ) : message ? (
              <p role="status" aria-live="polite" className={styles['success']}>
                {message}
              </p>
            ) : hasChanges ? (
              'You have unsaved changes.'
            ) : isCancellable(event.status) ? (
              <>
                To cancel, postpone or unpublish this event,{' '}
                <Link href={detailHref}>open the event page</Link>.
              </>
            ) : null}
          </div>
          <div className={styles['footerActions']}>
            <Link href={detailHref} className={styles['button']}>
              Cancel
            </Link>
            <button
              type="submit"
              form={FORM_ID}
              disabled={saving || !hasChanges || !draft.title.trim()}
              className={styles['primaryButton']}
            >
              {saving ? 'Saving…' : 'Save details'}
            </button>
          </div>
        </footer>
      </section>
    </div>,
    document.body,
  );
}

function SectionHeader({
  id,
  title,
  children,
}: {
  readonly id: string;
  readonly title: string;
  readonly children: ReactNode;
}) {
  return (
    <div className={styles['sectionHeader']}>
      <h2 id={id}>{title}</h2>
      <p>{children}</p>
    </div>
  );
}

function Field({
  id,
  label,
  hint,
  className,
  children,
}: {
  readonly id: string;
  readonly label: string;
  readonly hint?: string | undefined;
  readonly className?: string | undefined;
  readonly children: ReactNode;
}) {
  return (
    <div className={[styles['field'], className].filter(Boolean).join(' ')}>
      <label htmlFor={id} className={styles['label']}>
        {label}
      </label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className={styles['hint']}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
