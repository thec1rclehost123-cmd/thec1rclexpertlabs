'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import { PRODUCT_TIME_ZONE } from '@c1rcle/contracts';

import { describeApiError } from '@/lib/api/describe-error';
import { clearDraftPoster, getDraftPoster, saveDraftPoster } from '@/lib/events/draft-poster-store';
import {
  discardHostEventDraft,
  getHostEventDraft,
  saveHostEventDraft,
} from '@/lib/events/event-draft-repository';
import { eventMediaIssues } from '@/lib/events/event-media';
import { promoDraftIssues } from '@/lib/events/event-promo-codes';
import { issueMessages } from '@/lib/events/field-issues';
import { eventEndAtFromDraft, eventStartAtFromDraft } from '@/lib/events/venue-event-repository';
import { partnerPreviewFeatures } from '@/lib/partner/preview-features';

import { ThemedSelect } from '../ThemedSelect';

import { ClockTimeField } from './ClockTimeField';
import { todayInIndia } from './event-date-selection';
import styles from './event-editor.module.css';
import {
  compensationIssues,
  EVENT_CALENDAR_FIELD,
  externalVenueIssues,
  HOST_VENUE_FIELD,
  partneredVenueIssues,
  scheduleIssues,
  selectedPromoterIssues,
  ticketDraftIssues,
} from './event-step-issues';
import {
  EventAdvancedSettings,
  EventBasicDetails,
  getEventBasicsFieldErrors,
  EventDateTimeSection,
  EventEditorShell,
  EventPreview,
  EventPreviewOverlay,
  EventPromoterSelector,
  EventReview,
  EventEndTimeHint,
  FieldErrorText,
  invalidFieldProps,
  TicketTierEditor,
} from './EventEditorParts';
import { EventMediaStep } from './EventMediaStep';

import type {
  CalendarMonth,
  EventEditorData,
  EventEditorDraft,
  EventEditorStep,
  HostAvailabilityData,
  PartnerEventDetailData,
  VenueCalendarData,
} from '@/data/partner-data-source';
import type { FieldIssue } from '@/lib/events/field-issues';
import type { ChangeEvent } from 'react';

export { validateTicketNumbers } from './event-step-issues';

type EditorAvailability = VenueCalendarData | HostAvailabilityData;

export interface PartnerEventEditorProps {
  readonly data: EventEditorData;
  readonly availability: EditorAvailability;
  readonly mode: 'create' | 'edit';
  readonly eventId?: string;
  readonly initialStep?: string;
  readonly initialVenueId?: string;
  readonly initialDate?: string;
  readonly initialSlotId?: string;
  readonly acceptedSlotMode?: boolean;
  readonly restoreHostDraft?: boolean;
  readonly initialEvent?: PartnerEventDetailData;
  readonly organizationId?: string;
  readonly onSubmit?: (draft: EventEditorDraft, selectedSlotId: string) => Promise<void>;
}

const venueSteps: readonly EventEditorStep[] = [
  'basics',
  'schedule',
  'tickets',
  'promoters',
  'advanced',
  'media',
  'review',
];
const hostSteps: readonly EventEditorStep[] = [
  'venue',
  'basics',
  'tickets',
  'promoters',
  'advanced',
  'media',
  'review',
];
const DRAFT_RESTORE_TIMEOUT_MS = 8000;
const acceptedHostSteps: readonly EventEditorStep[] = [
  'basics',
  'tickets',
  'promoters',
  'advanced',
  'media',
  'review',
];

export function PartnerEventEditor({
  data,
  availability,
  mode,
  initialStep,
  initialVenueId,
  initialDate,
  initialSlotId,
  acceptedSlotMode = false,
  restoreHostDraft = true,
  initialEvent,
  organizationId,
  onSubmit,
}: PartnerEventEditorProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isHost = data.role === 'host';
  const steps = isHost ? (acceptedSlotMode ? acceptedHostSteps : hostSteps) : venueSteps;
  const initialDraft = useMemo(
    () => draftFromInput(data, initialEvent, initialVenueId, initialDate),
    [data, initialDate, initialEvent, initialVenueId],
  );
  const [draft, setDraft] = useState<EventEditorDraft>(initialDraft);
  const [selectedSlotId, setSelectedSlotId] = useState(initialSlotId ?? '');
  const [localStep, setLocalStep] = useState<EventEditorStep>(
    normaliseStep(initialStep ?? (acceptedSlotMode ? 'basics' : undefined), steps),
  );
  const [genrePickerOpen, setGenrePickerOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState<'closed' | 'guest' | 'mobile'>('closed');
  const [showErrors, setShowErrors] = useState(false);
  const [completedSteps, setCompletedSteps] = useState<ReadonlySet<EventEditorStep>>(
    () => new Set(),
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [draftReady, setDraftReady] = useState(
    mode !== 'create' || !organizationId || !restoreHostDraft,
  );
  const [draftDiscarded, setDraftDiscarded] = useState(false);
  const [draftTouched, setDraftTouched] = useState(false);
  const [draftSaveError, setDraftSaveError] = useState(false);
  const draftSaveQueue = useRef<Promise<unknown>>(Promise.resolve());
  const posterSaveQueue = useRef<Promise<unknown>>(Promise.resolve());
  const localPosterObjectUrl = useRef<string | null>(null);
  const restoredHostDraftOrganization = useRef<string | null>(null);
  const hostDraftRestoreGeneration = useRef(0);

  const clearLocalPosterPreview = () => {
    if (localPosterObjectUrl.current) URL.revokeObjectURL(localPosterObjectUrl.current);
    localPosterObjectUrl.current = null;
  };
  const queuePosterStorage = (operation: () => Promise<void>): Promise<void> => {
    const pending = posterSaveQueue.current
      .catch(() => undefined)
      .then(operation)
      .then(() => {
        setDraftSaveError(false);
      })
      .catch(() => {
        setDraftSaveError(true);
      });
    posterSaveQueue.current = pending;
    return pending;
  };

  useEffect(
    () => () => {
      if (localPosterObjectUrl.current) URL.revokeObjectURL(localPosterObjectUrl.current);
    },
    [],
  );

  useEffect(() => {
    if (mode !== 'create' || !organizationId || !restoreHostDraft) return;
    if (restoredHostDraftOrganization.current === organizationId) return;
    restoredHostDraftOrganization.current = organizationId;
    const generation = ++hostDraftRestoreGeneration.current;
    // Never leave the editor stuck behind the restore screen: if the draft API
    // or local poster storage stalls, open a fresh editor and ignore the late result.
    const restoreTimeout = window.setTimeout(() => {
      if (generation !== hostDraftRestoreGeneration.current) return;
      hostDraftRestoreGeneration.current += 1;
      setDraftReady(true);
    }, DRAFT_RESTORE_TIMEOUT_MS);
    getHostEventDraft(organizationId)
      .then(async ({ draft: saved }) => {
        if (generation !== hostDraftRestoreGeneration.current) return;
        if (saved && (saved.schemaVersion !== 1 || !isRestorableDraft(saved.data))) {
          await discardHostEventDraft(organizationId);
          await clearDraftPoster(organizationId);
          return;
        }
        const safeData = saved ? sanitizeEventDraft(saved.data) : {};
        let restoredPoster: File | null = null;
        if (saved) {
          try {
            restoredPoster = await getDraftPoster(organizationId);
          } catch {
            if (generation === hostDraftRestoreGeneration.current) setDraftSaveError(true);
          }
        } else {
          // A local file without its server draft is orphaned; never attach it
          // to a fresh event after the server draft has been submitted/removed.
          await clearDraftPoster(organizationId).catch(() => {
            if (generation === hostDraftRestoreGeneration.current) setDraftSaveError(true);
          });
        }
        if (generation !== hostDraftRestoreGeneration.current) return;
        const restoredPosterUrl = restoredPoster ? URL.createObjectURL(restoredPoster) : null;
        if (restoredPosterUrl) localPosterObjectUrl.current = restoredPosterUrl;
        const restoredDraft: EventEditorDraft = {
          ...initialDraft,
          ...(safeData as Partial<EventEditorDraft>),
          ...(initialVenueId ? { venueId: initialVenueId } : {}),
          ...(initialDate ? { date: initialDate, dateLabel: formatDateLabel(initialDate) } : {}),
          ...(restoredPoster
            ? {
                artwork: {
                  type: 'image' as const,
                  value: restoredPosterUrl ?? '',
                  alt: restoredPoster.name,
                  file: restoredPoster,
                },
              }
            : {}),
        };
        setDraft({
          ...restoredDraft,
        });
        setSelectedSlotId(
          initialSlotId ??
            (typeof saved?.data['selectedSlotId'] === 'string' ? saved.data['selectedSlotId'] : ''),
        );
        const savedStep =
          typeof saved?.data['step'] === 'string' ? saved.data['step'] : initialStep;
        setLocalStep(normaliseStep(savedStep, steps));
      })
      .catch(() => undefined)
      .finally(() => {
        window.clearTimeout(restoreTimeout);
        if (generation === hostDraftRestoreGeneration.current) setDraftReady(true);
      });
  }, [
    initialDate,
    initialDraft,
    initialSlotId,
    initialStep,
    initialVenueId,
    mode,
    organizationId,
    restoreHostDraft,
    steps,
  ]);

  const queryStep = searchParams.get('step') ?? undefined;
  const requestedStep = queryStep ? normaliseStep(queryStep, steps) : localStep;
  useEffect(() => {
    if (initialVenueId ?? initialDate) {
      // URL context is an external input; keep locally edited fields intact while syncing only location.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDraft((current) => ({
        ...current,
        ...(initialVenueId ? { venueId: initialVenueId } : {}),
        ...(initialDate ? { date: initialDate, dateLabel: formatDateLabel(initialDate) } : {}),
      }));
    }
  }, [initialDate, initialVenueId]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedSlotId(initialSlotId ?? '');
  }, [initialSlotId]);

  const hostAvailability = isHost ? (availability as HostAvailabilityData) : undefined;
  const selectedVenueAvailability = hostAvailability?.venues.find(
    (item) => item.venue.id === draft.venueId,
  );
  const months = isHost
    ? (selectedVenueAvailability?.months ?? [])
    : (availability as VenueCalendarData).months;
  const externalVenue = Boolean(draft.externalVenue);
  const venueName = externalVenue
    ? draft.externalVenue?.name.trim()
      ? draft.externalVenue.name
      : 'Venue name'
    : isHost
      ? (selectedVenueAvailability?.venue.name ?? 'Choose a partnered venue')
      : (data.venues.find((venue) => venue.id === draft.venueId)?.name ?? 'Your venue');
  const selectedWindow = months
    .flatMap((month) => month.days)
    .flatMap((day) => day.slots)
    .find((slot) => slot.id === selectedSlotId);
  useEffect(() => {
    if (
      !isHost ||
      mode !== 'create' ||
      !selectedSlotId ||
      draft.time.trim() ||
      !selectedWindow?.startTime ||
      !selectedWindow.endTime
    )
      return;
    const start = new Intl.DateTimeFormat('en-GB', {
      timeZone: PRODUCT_TIME_ZONE,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(selectedWindow.startTime));
    const end = new Intl.DateTimeFormat('en-GB', {
      timeZone: PRODUCT_TIME_ZONE,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(
      new Date(
        Math.min(
          Date.parse(selectedWindow.startTime) + 4 * 60 * 60 * 1000,
          Date.parse(selectedWindow.endTime),
        ),
      ),
    );
    // A direct link can restore the slot ID without the corresponding local
    // times. Seed a valid range from that slot instead of showing a bogus
    // 6–10 PM selection over a booked interval.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraft((current) =>
      current.time.trim() ? current : { ...current, time: start, endTime: end },
    );
  }, [draft.time, isHost, mode, selectedSlotId, selectedWindow]);
  const timeErrors = useMemo(() => {
    if (!selectedWindow?.startTime || !selectedWindow.endTime) return [];
    const start = eventStartAtFromDraft(draft);
    const end = draft.endTime?.trim()
      ? eventEndAtFromDraft(draft)
      : start
        ? new Date(
            Math.min(Date.parse(start) + 24 * 60 * 60 * 1000, Date.parse(selectedWindow.endTime)),
          ).toISOString()
        : null;
    return !start ||
      !end ||
      Date.parse(start) < Date.parse(selectedWindow.startTime) ||
      Date.parse(end) > Date.parse(selectedWindow.endTime) ||
      Date.parse(end) - Date.parse(start) > 24 * 60 * 60 * 1000
      ? ['Choose start and end times inside the selected available window.']
      : [];
  }, [draft, selectedWindow]);
  // A URL is a navigation request, never evidence that earlier steps were completed.
  const firstIncompleteIndex = steps.findIndex(
    (step) =>
      !completedSteps.has(step) ||
      validateStep(step, draft, {
        host: isHost && mode === 'create',
        selectedSlot: acceptedSlotMode || Boolean(initialEvent) || Boolean(selectedSlotId),
        steps,
        requireCopy: mode === 'create',
        assignablePromoterIds: new Set(data.promoters.map((promoter) => promoter.id)),
      }).length > 0 ||
      (step === 'venue' && timeErrors.length > 0),
  );
  const reachableIndex = firstIncompleteIndex < 0 ? steps.length - 1 : firstIncompleteIndex;
  const currentStep =
    steps[Math.min(steps.indexOf(requestedStep), reachableIndex)] ?? steps[0] ?? 'basics';
  useEffect(() => {
    if (requestedStep === currentStep) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set('step', currentStep);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [currentStep, pathname, requestedStep, router, searchParams]);

  useEffect(() => {
    if (
      !draftReady ||
      draftDiscarded ||
      submitting ||
      !draftTouched ||
      mode !== 'create' ||
      !organizationId
    )
      return;
    const timer = window.setTimeout(() => {
      const data = sanitizeEventDraft({ ...draft, selectedSlotId, step: localStep });
      draftSaveQueue.current = draftSaveQueue.current
        .catch(() => undefined)
        .then(() => saveHostEventDraft(organizationId, data))
        .then(() => {
          setDraftSaveError(false);
        })
        .catch(() => {
          setDraftSaveError(true);
        });
    }, 250);
    return () => {
      window.clearTimeout(timer);
    };
  }, [
    draft,
    draftDiscarded,
    draftReady,
    draftTouched,
    localStep,
    mode,
    organizationId,
    selectedSlotId,
    submitting,
  ]);

  const validationErrors = useMemo(
    () => [
      ...validateDraft(draft, isHost && mode === 'create', mode === 'create'),
      ...validateCompensation(draft),
      ...(isHost && mode === 'create'
        ? validateSelectedPromoters(draft, new Set(data.promoters.map((promoter) => promoter.id)))
        : []),
      ...timeErrors,
    ],
    [data.promoters, draft, isHost, mode, timeErrors],
  );
  const stepFieldIssues = useMemo(
    () =>
      stepIssues(currentStep, draft, {
        host: isHost && mode === 'create',
        selectedSlot: acceptedSlotMode || Boolean(initialEvent) ? true : Boolean(selectedSlotId),
        steps,
        requireCopy: mode === 'create',
        assignablePromoterIds: new Set(data.promoters.map((promoter) => promoter.id)),
      }),
    [
      acceptedSlotMode,
      currentStep,
      data.promoters,
      draft,
      initialEvent,
      isHost,
      mode,
      selectedSlotId,
      steps,
    ],
  );

  const updateQuery = (
    values: Record<string, string | undefined>,
    history: 'replace' | 'push' = 'replace',
  ) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(values).forEach(([key, value]) => {
      if (value) params.set(key, value);
      else params.delete(key);
    });
    const href = `${pathname}${params.size ? `?${params.toString()}` : ''}`;
    if (history === 'push') router.push(href, { scroll: false });
    else router.replace(href, { scroll: false });
  };

  const update = (values: Partial<EventEditorDraft>) => {
    if (values.artwork) {
      const nextObjectUrl = values.artwork.value.startsWith('blob:') ? values.artwork.value : null;
      if (localPosterObjectUrl.current !== nextObjectUrl) clearLocalPosterPreview();
      localPosterObjectUrl.current = nextObjectUrl;
      if (mode === 'create' && organizationId) {
        if (values.artwork.file) {
          const file = values.artwork.file;
          void queuePosterStorage(() => saveDraftPoster(organizationId, file));
        } else {
          void queuePosterStorage(() => clearDraftPoster(organizationId));
        }
      }
    }
    setDraftDiscarded(false);
    setDraftTouched(true);
    setDraft((current) => ({ ...current, ...values }));
    const currentIndex = steps.indexOf(currentStep);
    setCompletedSteps(
      (current) => new Set([...current].filter((step) => steps.indexOf(step) < currentIndex)),
    );
    setShowErrors(false);
    setSubmitError(null);
    if (values.venueId) updateQuery({ venue: values.venueId, date: undefined, slot: undefined });
    if (values.date) updateQuery({ date: values.date });
  };
  const chooseDate = (day: { readonly date: string; readonly day: number }) => {
    setSelectedSlotId('');
    update({
      date: day.date,
      dateLabel: formatDateLabel(day.date),
      // Host times come from the chosen date's slots, so they no longer apply on
      // another date. Venue times are typed freely and should survive a date change.
      ...(isHost && draft.date !== day.date ? { time: '', endTime: '' } : {}),
    });
    updateQuery({ date: day.date, slot: undefined });
  };
  const chooseSlot = (slotId: string, label: string) => {
    setSelectedSlotId(slotId);
    const slot = months
      .flatMap((month) => month.days)
      .flatMap((day) => day.slots)
      .find((item) => item.id === slotId);
    const clock = (value: string) =>
      new Intl.DateTimeFormat('en-GB', {
        timeZone: PRODUCT_TIME_ZONE,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(new Date(value));
    update({
      time: slot?.startTime ? clock(slot.startTime) : label,
      ...(slot?.startTime && slot.endTime
        ? {
            endTime: clock(
              new Date(
                Math.min(Date.parse(slot.startTime) + 4 * 60 * 60 * 1000, Date.parse(slot.endTime)),
              ).toISOString(),
            ),
          }
        : {}),
    });
    updateQuery({ slot: slotId });
  };
  const chooseVenue = (venueId: string) => {
    setDraftDiscarded(false);
    setDraftTouched(true);
    setSelectedSlotId('');
    const venue = data.venues.find((item) => item.id === venueId);
    const external = venueId === 'external';
    setDraft((current) => {
      const { externalVenue: previousExternal, ...rest } = current;
      return {
        ...rest,
        venueId: external ? '' : venueId,
        date: '',
        dateLabel: '',
        time: '',
        endTime: '',
        ...(external
          ? {
              externalVenue: previousExternal ?? {
                name: '',
                address: '',
                managerName: '',
                managerPhone: '',
                managerEmail: '',
              },
            }
          : {}),
        ...(venue ? { artwork: venue.artwork } : {}),
      };
    });
    clearLocalPosterPreview();
    if (isHost && mode === 'create' && organizationId) {
      void queuePosterStorage(() => clearDraftPoster(organizationId));
    }
    setCompletedSteps(new Set());
    setShowErrors(false);
    updateQuery({ venue: external ? undefined : venueId, date: undefined, slot: undefined });
  };
  const fieldIssues: readonly FieldIssue[] = showErrors ? stepFieldIssues : [];
  const moveStep = (step: EventEditorStep) => {
    if (steps.indexOf(step) > reachableIndex) return;
    setShowErrors(false);
    setDraftTouched(true);
    setLocalStep(step);
    updateQuery({ step }, 'push');
  };
  const nextStep = async () => {
    const errors = validateStep(currentStep, draft, {
      host: isHost && mode === 'create',
      selectedSlot: acceptedSlotMode || Boolean(initialEvent) ? true : Boolean(selectedSlotId),
      steps,
      requireCopy: mode === 'create',
      assignablePromoterIds: new Set(data.promoters.map((promoter) => promoter.id)),
    });
    if ((currentStep === 'venue' || currentStep === 'review') && timeErrors.length) {
      setSubmitError(timeErrors[0] ?? null);
      return;
    }
    if (errors.length) {
      // Render the field errors now so focus can land on the first invalid field.
      flushSync(() => {
        setShowErrors(true);
      });
      focusFirstInvalidField();
      return;
    }
    setCompletedSteps((current) => new Set([...current, currentStep]));
    const index = steps.indexOf(currentStep);
    const next = steps[index + 1];
    if (next) {
      setDraftTouched(true);
      setShowErrors(false);
      setLocalStep(next);
      updateQuery({ step: next }, 'push');
    } else if (onSubmit) {
      setSubmitting(true);
      setSubmitError(null);
      try {
        let submissionDraft = draft;
        if (isHost && draft.externalVenue && organizationId) {
          const workflowKey = draft.externalWorkflowKey ?? crypto.randomUUID();
          submissionDraft = { ...draft, externalWorkflowKey: workflowKey };
          setDraft(submissionDraft);
          setDraftTouched(true);
          draftSaveQueue.current = draftSaveQueue.current
            .catch(() => undefined)
            .then(() =>
              saveHostEventDraft(
                organizationId,
                sanitizeEventDraft({ ...submissionDraft, selectedSlotId, step: localStep }),
              ),
            );
          await draftSaveQueue.current;
        }
        if (mode === 'create') {
          // Let any debounced autosave already in flight settle before the
          // submit handler deletes the draft. Otherwise its late PUT can
          // recreate the submitted draft after the successful submission.
          await draftSaveQueue.current.catch(() => undefined);
        }
        if (organizationId) await posterSaveQueue.current;
        await onSubmit(submissionDraft, selectedSlotId);
        // The page can stay open for a moment while the next one loads. Without
        // this, autosave would bring back the draft of an event just submitted.
        setDraftDiscarded(true);
      } catch (error) {
        setSubmitError(describeApiError(error, 'The event could not be submitted.'));
      } finally {
        setSubmitting(false);
      }
    } else setShowErrors(true);
  };
  const previousStep = () => {
    const index = steps.indexOf(currentStep);
    const previous = steps[index - 1];
    if (previous) moveStep(previous);
  };
  const uploadArtwork = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = '';
    if (
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      setSubmitError('Use a JPG, PNG or WebP poster up to 5 MB.');
      return;
    }
    setSubmitError(null);
    update({ artwork: { type: 'image', value: URL.createObjectURL(file), alt: file.name, file } });
  };
  const addArtist = (artist: string) => {
    const name = artist.trim();
    if (name && !draft.artists.includes(name)) update({ artists: [...draft.artists, name] });
  };
  const nextLabel = submitting
    ? 'Publishing…'
    : currentStep === 'review'
      ? mode === 'edit'
        ? 'Save changes'
        : isHost && !acceptedSlotMode
          ? 'Submit for approval'
          : 'Publish event'
      : 'Continue';
  if (!draftReady)
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-[60vh] w-full flex-col items-center justify-center gap-4 px-6 text-center"
      >
        <span
          aria-hidden="true"
          className="h-8 w-8 animate-spin rounded-full border-2 border-white/15 border-t-white/80 motion-reduce:animate-none"
        />
        <p className="text-sm text-white/70">Restoring your saved event draft…</p>
      </div>
    );

  const discardDraft = async () => {
    setDraftDiscarded(true);
    if (organizationId) {
      await discardHostEventDraft(organizationId);
      await queuePosterStorage(() => clearDraftPoster(organizationId));
    }
    setDraft(initialDraft);
    setSelectedSlotId(initialSlotId ?? '');
    setLocalStep(steps[0] ?? 'basics');
    setCompletedSteps(new Set());
    setShowErrors(false);
    updateQuery({ step: steps[0], venue: initialVenueId, date: initialDate, slot: initialSlotId });
    setDraftSaveError(false);
    setDraftTouched(false);
  };
  const pageTitle = mode === 'edit' ? 'Edit event' : 'Create event';
  return (
    <EventEditorShell studio={data.role} artwork={draft.artwork}>
      <header className={styles['editorHeader']}>
        <Link
          className={styles['cancelLink']}
          href={isHost ? '/partner/host/events' : '/partner/venue/events'}
        >
          ← Back
        </Link>
        <div className={styles['headingRow']}>
          <div>
            <h1>{pageTitle}</h1>
          </div>
          {mode === 'create' && (isHost || organizationId) ? (
            <button
              className={styles['actionButton']}
              type="button"
              onClick={() => void discardDraft()}
            >
              Discard draft
            </button>
          ) : null}
        </div>
      </header>
      {draftSaveError ? (
        <p role="status">
          Your latest changes could not be saved. Keep this tab open and try again.
        </p>
      ) : null}
      <div className={styles['layout']}>
        <nav className={styles['sectionNav']} aria-label="Event setup sections">
          <span className={styles['sectionNavLabel']}>Event setup</span>
          {steps.map((step, index) => {
            const done =
              completedSteps.has(step) &&
              (firstIncompleteIndex < 0 || index < firstIncompleteIndex);
            const active = currentStep === step;
            return (
              <button
                className={[
                  styles['sectionStep'],
                  active ? styles['sectionStepActive'] : '',
                  done ? styles['sectionStepDone'] : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                key={step}
                type="button"
                aria-current={active ? 'step' : undefined}
                onClick={() => {
                  if (index <= reachableIndex) moveStep(step);
                }}
                disabled={index > reachableIndex}
              >
                <span className={styles['sectionStepNumber']}>{done ? '✓' : index + 1}</span>
                <span>{labelForStep(step)}</span>
              </button>
            );
          })}
        </nav>
        <section className={styles['formColumn']} aria-label="Event editor form">
          {currentStep === 'venue' ? (
            <VenueStep
              data={data}
              draft={draft}
              onVenue={chooseVenue}
              update={update}
              onDate={chooseDate}
              onSlot={chooseSlot}
              availability={months}
              selectedSlotId={selectedSlotId}
              issues={fieldIssues}
            />
          ) : null}
          {currentStep === 'basics' ? (
            <>
              <EventBasicDetails
                data={data}
                draft={draft}
                editMode={mode === 'edit'}
                showDescription={mode === 'create'}
                showSchedule={false}
                update={update}
                onArtistAdd={addArtist}
                onArtistRemove={(artist) => {
                  update({ artists: draft.artists.filter((item) => item !== artist) });
                }}
                genrePickerOpen={genrePickerOpen}
                onToggleGenres={() => {
                  setGenrePickerOpen((open) => !open);
                }}
                fieldErrors={
                  showErrors ? getEventBasicsFieldErrors(draft, mode === 'create') : undefined
                }
              />
            </>
          ) : null}
          {currentStep === 'schedule' ? (
            <EventDateTimeSection
              months={months}
              selectedDate={draft.date}
              time={draft.time}
              {...(draft.endTime !== undefined ? { endTime: draft.endTime } : {})}
              editorRole="venue"
              onDate={chooseDate}
              onTime={(time) => {
                update({ time });
              }}
              onEndTime={(endTime) => {
                update({ endTime });
              }}
              onSlot={chooseSlot}
              issues={fieldIssues}
            />
          ) : null}
          {currentStep === 'tickets' ? (
            <TicketTierEditor
              tiers={draft.ticketTiers}
              issues={fieldIssues}
              onChange={(ticketTiers) => {
                update({ ticketTiers });
              }}
            />
          ) : null}
          {currentStep === 'media' ? (
            <EventMediaStep draft={draft} update={update} issues={fieldIssues} />
          ) : null}
          {currentStep === 'advanced' ? (
            <EventAdvancedSettings
              draft={draft}
              update={update}
              role={data.role}
              issues={fieldIssues}
            />
          ) : null}
          {currentStep === 'promoters' ? (
            <EventPromoterSelector data={data} draft={draft} update={update} issues={fieldIssues} />
          ) : null}
          {currentStep === 'review' ? (
            <EventReview
              draft={draft}
              venueName={venueName}
              editMode={mode === 'edit'}
              errors={showErrors ? validationErrors : []}
              studio={data.role}
              acceptedSlotMode={acceptedSlotMode}
            />
          ) : null}
          {submitError ? (
            <div className={styles['validation']} role="alert">
              {submitError}
            </div>
          ) : null}
          <div className={styles['actions']}>
            {steps.indexOf(currentStep) > 0 ? (
              <button
                className={styles['actionButton']}
                type="button"
                onClick={previousStep}
                disabled={submitting}
              >
                Back
              </button>
            ) : null}
            <button
              className={[styles['actionButton'], styles['actionButtonPrimary']].join(' ')}
              type="button"
              onClick={() => {
                void nextStep();
              }}
              disabled={submitting}
            >
              {nextLabel} <span aria-hidden="true">→</span>
            </button>
          </div>
          {currentStep === 'review' && externalVenue ? (
            <p className={styles['muted']} role="status">
              C1RCLE review is required before this event can be published.
            </p>
          ) : null}
          {currentStep === 'review' && !onSubmit ? (
            <div className={styles['unavailable']}>
              Frontend-only fixture:{' '}
              {isHost
                ? 'submission for approval'
                : mode === 'edit'
                  ? 'saving changes'
                  : 'publishing'}{' '}
              is unavailable until the backend mutation contract is connected.
            </div>
          ) : null}
        </section>
        <EventPreview
          draft={draft}
          venueName={venueName}
          artworkOptions={data.artworkOptions}
          canPreview={currentStep === 'review' && validationErrors.length === 0}
          onArtwork={(artwork) => {
            update({ artwork });
          }}
          onUpload={uploadArtwork}
          onOpen={(modeChoice) => {
            setPreviewMode(modeChoice);
          }}
        />
      </div>
      {previewMode !== 'closed' ? (
        <EventPreviewOverlay
          mode={previewMode}
          draft={draft}
          venueName={venueName}
          role={data.role}
          onClose={() => {
            setPreviewMode('closed');
          }}
        />
      ) : null}
    </EventEditorShell>
  );
}

function VenueStep({
  data,
  draft,
  availability,
  selectedSlotId,
  onVenue,
  update,
  onDate,
  onSlot,
  issues,
}: {
  readonly issues: readonly FieldIssue[];
  readonly data: EventEditorData;
  readonly draft: EventEditorDraft;
  readonly availability: readonly CalendarMonth[];
  readonly selectedSlotId: string;
  readonly onVenue: (id: string) => void;
  readonly update: (values: Partial<EventEditorDraft>) => void;
  readonly onDate: (day: { readonly date: string; readonly day: number }) => void;
  readonly onSlot: (id: string, label: string) => void;
}) {
  return (
    <>
      <section className={styles['card']}>
        <div className={styles['cardTitle']}>Choose a venue</div>
        <div className={styles['field']}>
          <label htmlFor="host-event-venue">Venue</label>
          <ThemedSelect
            id="host-event-venue"
            className={styles['selectTrigger']}
            {...invalidFieldProps(issues, HOST_VENUE_FIELD)}
            value={draft.externalVenue ? 'external' : draft.venueId}
            onChange={(next) => {
              onVenue(next);
            }}
            options={[
              { value: '', label: 'Select a venue' },
              ...(data.role === 'host' && partnerPreviewFeatures.externalVenueApproval
                ? [{ value: 'external', label: 'Venue not on C1RCLE' }]
                : []),
              ...data.venues.map((venue) => ({
                value: venue.id,
                label: `${venue.name} · ${venue.meta}`,
              })),
            ]}
          />
          <FieldErrorText issues={issues} field={HOST_VENUE_FIELD} />
        </div>
        {draft.venueId ? (
          <div className={styles['selectedContext']}>
            {data.venues.find((venue) => venue.id === draft.venueId)?.name}
            <span>Choose an open date and time</span>
          </div>
        ) : null}
      </section>
      {draft.externalVenue ? (
        <section className={styles['card']} aria-label="Non-partnered venue details">
          <div className={styles['cardTitle']}>Venue details</div>
          <div className={styles['fieldStack']}>
            {(['name', 'address'] as const).map((key) => (
              <div className={styles['field']} key={key}>
                <label htmlFor={`external-${key}`}>
                  {key === 'name' ? 'Venue name' : 'Full venue address'}
                </label>
                <input
                  id={`external-${key}`}
                  {...invalidFieldProps(issues, `external-${key}`)}
                  value={draft.externalVenue?.[key] ?? ''}
                  onChange={(event) => {
                    if (draft.externalVenue)
                      update({
                        externalVenue: { ...draft.externalVenue, [key]: event.target.value },
                      });
                  }}
                />
                <FieldErrorText issues={issues} field={`external-${key}`} />
              </div>
            ))}
            <div className={styles['twoColumns']}>
              {(['city', 'region', 'postalCode', 'country', 'mapUrl'] as const).map((key) => (
                <div className={styles['field']} key={key}>
                  <label htmlFor={`external-${key}`}>
                    {key === 'mapUrl'
                      ? 'Map link (optional)'
                      : `${key === 'postalCode' ? 'Postal code' : key.slice(0, 1).toUpperCase() + key.slice(1)} (optional)`}
                  </label>
                  <input
                    id={`external-${key}`}
                    {...invalidFieldProps(issues, `external-${key}`)}
                    type={key === 'mapUrl' ? 'url' : 'text'}
                    value={draft.externalVenue?.[key] ?? ''}
                    onChange={(event) => {
                      if (draft.externalVenue)
                        update({
                          externalVenue: { ...draft.externalVenue, [key]: event.target.value },
                        });
                    }}
                  />
                  <FieldErrorText issues={issues} field={`external-${key}`} />
                </div>
              ))}
            </div>
            <div className={styles['twoColumns']}>
              <div className={styles['field']}>
                <label htmlFor="external-date">Event date · IST</label>
                <input
                  id="external-date"
                  {...invalidFieldProps(issues, 'external-date')}
                  type="date"
                  min={todayInIndia()}
                  value={draft.date}
                  onChange={(event) => {
                    update({
                      date: event.target.value,
                      dateLabel: event.target.value ? formatDateLabel(event.target.value) : '',
                    });
                  }}
                />
                <FieldErrorText issues={issues} field="external-date" />
              </div>
              <div className={styles['field']}>
                <label htmlFor="external-start">Start time · IST</label>
                <ClockTimeField
                  id="external-start"
                  label="Start time"
                  {...invalidFieldProps(issues, 'external-start')}
                  value={draft.time}
                  onChange={(next) => {
                    update({ time: next });
                  }}
                />
                <FieldErrorText issues={issues} field="external-start" />
              </div>
              <div className={styles['field']}>
                <label htmlFor="external-end">End time · IST</label>
                <ClockTimeField
                  id="external-end"
                  label="End time"
                  {...invalidFieldProps(issues, 'external-end')}
                  value={draft.endTime}
                  onChange={(next) => {
                    update({ endTime: next });
                  }}
                  optional
                />
                <FieldErrorText issues={issues} field="external-end" />
                <EventEndTimeHint
                  date={draft.date}
                  time={draft.time}
                  endTime={draft.endTime}
                  issues={issues}
                  field="external-end"
                />
              </div>
            </div>
            <div className={styles['cardTitle']}>Venue manager contact</div>
            <p className={styles['muted']}>
              Enter the manager you spoke with. C1RCLE admin approval is required.
            </p>
            {(['managerName', 'managerPhone', 'managerEmail'] as const).map((key) => (
              <div className={styles['field']} key={key}>
                <label htmlFor={`external-${key}`}>
                  {key === 'managerName'
                    ? 'Manager name'
                    : key === 'managerPhone'
                      ? 'Phone number'
                      : 'Email (optional)'}
                </label>
                <input
                  id={`external-${key}`}
                  {...invalidFieldProps(issues, `external-${key}`)}
                  type={key === 'managerPhone' ? 'tel' : key === 'managerEmail' ? 'email' : 'text'}
                  value={draft.externalVenue?.[key] ?? ''}
                  onChange={(event) => {
                    if (draft.externalVenue)
                      update({
                        externalVenue: { ...draft.externalVenue, [key]: event.target.value },
                      });
                  }}
                />
                <FieldErrorText issues={issues} field={`external-${key}`} />
              </div>
            ))}
          </div>
        </section>
      ) : null}
      {draft.venueId && availability.length ? (
        <EventDateTimeSection
          months={availability}
          selectedDate={draft.date}
          selectedSlotId={selectedSlotId}
          editorRole="host"
          time={draft.time}
          endTime={draft.endTime ?? ''}
          onTime={(time) => {
            update({ time });
          }}
          onEndTime={(endTime) => {
            update({ endTime });
          }}
          onDate={onDate}
          onSlot={onSlot}
          issues={issues}
        />
      ) : draft.venueId ? (
        <section className={styles['card']} role="status">
          <div className={styles['cardTitle']}>No available dates</div>
          <p className={styles['muted']}>Choose another partnered venue to continue.</p>
          <FieldErrorText issues={issues} field={EVENT_CALENDAR_FIELD} />
        </section>
      ) : null}
    </>
  );
}

function draftFromInput(
  data: EventEditorData,
  event: PartnerEventDetailData | undefined,
  initialVenueId: string | undefined,
  initialDate: string | undefined,
): EventEditorDraft {
  const base = data.defaultDraft;
  if (!event)
    return {
      ...base,
      ...(initialVenueId ? { venueId: initialVenueId } : {}),
      ...(initialDate ? { date: initialDate, dateLabel: formatDateLabel(initialDate) } : {}),
    };
  const parsedPrice = Number(event.event.priceLabel.replace(/[^0-9]/g, ''));
  const firstPrice = parsedPrice > 0 ? parsedPrice : (base.ticketTiers[0]?.price ?? 1000);
  const eventDate = eventDateAsIso(event.event.dateLabel);
  return {
    ...base,
    name: event.event.name,
    venueId: data.venues.find((venue) => venue.name === event.event.venue)?.id ?? base.venueId,
    date: initialDate ?? eventDate,
    dateLabel: event.event.dateLabel,
    time: event.event.timeLabel,
    genres: event.event.tag.split(' · ').filter(Boolean),
    artwork: event.event.artwork,
    ticketTiers: event.salesSummary.tiers
      .map((tier, index) => ({
        id: `edit-tier-${String(index)}`,
        name: tier.name,
        price:
          Number(tier.money.replace(/[^0-9]/g, '')) /
          Math.max(1, Number(tier.count.replace(/[^0-9]/g, ''))),
        quantity: Number(tier.count.replace(/[^0-9]/g, '')),
      }))
      .concat(
        event.salesSummary.tiers.length
          ? []
          : [
              {
                id: 'edit-tier-1',
                name: 'General Admission',
                price: firstPrice,
                // Event capacity is the room/fire-safety limit, not ticket
                // inventory. Keep the fallback from the editor's ticket tier.
                quantity: base.ticketTiers[0]?.quantity ?? 0,
              },
            ],
      ),
  };
}

function basicsIssues(
  draft: Pick<EventEditorDraft, 'name' | 'description'>,
  requireCopy: boolean,
): FieldIssue[] {
  const fieldErrors = getEventBasicsFieldErrors(draft, requireCopy);
  return [
    ...(fieldErrors.name ? [{ field: 'event-name', message: fieldErrors.name }] : []),
    ...(fieldErrors.description
      ? [{ field: 'event-description', message: fieldErrors.description }]
      : []),
  ];
}

function validateDraft(draft: EventEditorDraft, host: boolean, requireCopy = false) {
  const issues: FieldIssue[] = [
    ...promoDraftIssues(draft),
    ...eventMediaIssues(draft),
    ...basicsIssues(draft, requireCopy),
  ];
  // Only new events must start today or later; an existing event may already be past.
  const rejectPastDates = requireCopy;
  if (host && draft.externalVenue) issues.push(...externalVenueIssues(draft, rejectPastDates));
  else if (host && !draft.venueId)
    issues.push({ field: HOST_VENUE_FIELD, message: 'Choose a venue.' });
  issues.push(
    // External-venue timing is checked by externalVenueIssues; the partnered-venue
    // Host flow uses the slot timeline. Only the Venue's typed times need it here.
    ...scheduleIssues(draft, rejectPastDates, !host),
    ...ticketDraftIssues(draft),
  );
  return issueMessages(issues);
}

interface StepValidationContext {
  readonly host: boolean;
  readonly selectedSlot: boolean;
  readonly steps: readonly EventEditorStep[];
  readonly requireCopy: boolean;
  readonly assignablePromoterIds: ReadonlySet<string>;
}

/** Issues for one editing step, each tied to the field that shows it. Review has none. */
function stepIssues(
  step: EventEditorStep,
  draft: EventEditorDraft,
  context: StepValidationContext,
): FieldIssue[] {
  if (step === 'venue')
    return draft.externalVenue
      ? externalVenueIssues(draft, context.requireCopy)
      : partneredVenueIssues(draft, context.selectedSlot, context.requireCopy);
  if (step === 'basics') return basicsIssues(draft, context.requireCopy);
  if (step === 'schedule') return scheduleIssues(draft, context.requireCopy, !context.host);
  if (step === 'tickets') return ticketDraftIssues(draft);
  if (step === 'media') return eventMediaIssues(draft);
  if (step === 'advanced') return promoDraftIssues(draft);
  if (step === 'promoters')
    return [
      ...compensationIssues(draft),
      ...(context.host ? selectedPromoterIssues(draft, context.assignablePromoterIds) : []),
    ];
  return [];
}

function validateStep(
  step: EventEditorStep,
  draft: EventEditorDraft,
  context: StepValidationContext,
): string[] {
  if (step !== 'review') return issueMessages(stepIssues(step, draft, context));
  return [
    ...validateDraft(draft, context.host, context.requireCopy),
    ...validateCompensation(draft),
    ...(context.host ? validateSelectedPromoters(draft, context.assignablePromoterIds) : []),
    ...(context.host &&
    !draft.externalVenue &&
    context.steps.includes('venue') &&
    !context.selectedSlot
      ? ['Choose an available venue time.']
      : []),
  ];
}

function validateSelectedPromoters(
  draft: EventEditorDraft,
  assignablePromoterIds: ReadonlySet<string>,
): string[] {
  return issueMessages(selectedPromoterIssues(draft, assignablePromoterIds));
}

function validateCompensation(draft: EventEditorDraft): readonly string[] {
  return issueMessages(compensationIssues(draft));
}

/** Move focus to the first field marked invalid, or bring the first error into view. */
function focusFirstInvalidField() {
  const form = document.querySelector('[aria-label="Event editor form"]') ?? document;
  const invalid = form.querySelector<HTMLElement>('[aria-invalid="true"]');
  if (invalid) {
    invalid.focus();
    return;
  }
  const message = form.querySelector<HTMLElement>('[data-field-error]') as Partial<
    Pick<HTMLElement, 'scrollIntoView'>
  > | null;
  message?.scrollIntoView?.({ block: 'center' });
}
function normaliseStep(
  value: string | undefined,
  steps: readonly EventEditorStep[],
): EventEditorStep {
  return value && steps.includes(value as EventEditorStep)
    ? (value as EventEditorStep)
    : (steps[0] ?? 'basics');
}
function labelForStep(step: EventEditorStep) {
  return (
    {
      venue: 'Venue',
      basics: 'Event details',
      schedule: 'Date & time',
      tickets: 'Tickets',
      promoters: 'Promoters',
      media: 'Media',
      advanced: 'Advanced',
      review: 'Review',
    } satisfies Record<EventEditorStep, string>
  )[step];
}
function formatDateLabel(value: string) {
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: PRODUCT_TIME_ZONE,
      }).format(date);
}
function eventDateAsIso(value: string) {
  const date = new Date(`${value}, 2026 UTC`);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

function isRestorableDraft(data: Record<string, unknown>): boolean {
  if (typeof data['name'] !== 'string' || typeof data['description'] !== 'string') return false;
  if (data['ticketTiers'] !== undefined && !Array.isArray(data['ticketTiers'])) return false;
  if (data['selectedPromoterIds'] !== undefined && !Array.isArray(data['selectedPromoterIds']))
    return false;
  if (data['externalWorkflowKey'] !== undefined && typeof data['externalWorkflowKey'] !== 'string')
    return false;
  const external = data['externalVenue'];
  if (external !== undefined) {
    if (!external || typeof external !== 'object') return false;
    const venue = external as Record<string, unknown>;
    if (
      ['name', 'address', 'managerName', 'managerPhone', 'managerEmail'].some(
        (key) => typeof venue[key] !== 'string',
      )
    )
      return false;
  }
  return true;
}

function sanitizeEventDraft(value: unknown): Record<string, unknown> {
  const visit = (input: unknown, key = ''): unknown => {
    if (/file|token|credential|uploadurl|signedurl|authorization/i.test(key)) return undefined;
    if (typeof input === 'string') {
      if (/^(blob:|data:)/i.test(input)) return undefined;
      try {
        const url = new URL(input);
        if (
          url.searchParams.has('X-Goog-Signature') ||
          url.searchParams.has('X-Amz-Signature') ||
          url.searchParams.has('token')
        )
          return undefined;
      } catch {
        /* Non-URL editor values are safe to persist. */
      }
      return input;
    }
    if (Array.isArray(input))
      return input.map((entry) => visit(entry)).filter((entry) => entry !== undefined);
    if (input && typeof input === 'object') {
      if (key === 'artwork') {
        const value = (input as Record<string, unknown>)['value'];
        if (typeof value === 'string' && /^(blob:|data:)/i.test(value)) return undefined;
      }
      const result: Record<string, unknown> = {};
      for (const [childKey, childValue] of Object.entries(input)) {
        const safe = visit(childValue, childKey);
        if (safe !== undefined) result[childKey] = safe;
      }
      return result;
    }
    if (input === null || ['string', 'number', 'boolean'].includes(typeof input)) return input;
    return undefined;
  };
  const safe = visit(value);
  const allowed = new Set([
    'media',
    'externalVenue',
    'name',
    'description',
    'venueId',
    'visibilityMode',
    'addressDisclosure',
    'date',
    'dateLabel',
    'time',
    'endTime',
    'genres',
    'artists',
    'artwork',
    'ticketTiers',
    'selectedPromoterIds',
    'tableType',
    'promoCodes',
    'promoCodeSettings',
    'pricingRule',
    'compensation',
    'commissionRate',
    'salaryNotes',
    'tierCommissions',
    'salaryAmount',
    'salaryPeriod',
    'promoterOverrides',
    'earlyBirdDiscountPercent',
    'lateArrivalChargePercent',
    'selectedSlotId',
    'step',
    'externalWorkflowKey',
  ]);
  return safe && typeof safe === 'object' && !Array.isArray(safe)
    ? Object.fromEntries(Object.entries(safe).filter(([key]) => allowed.has(key)))
    : {};
}
