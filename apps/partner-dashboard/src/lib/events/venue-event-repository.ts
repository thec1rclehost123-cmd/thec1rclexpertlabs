import { z } from 'zod';

import {
  assignPromoterSchema,
  cancelEventSchema,
  createEventSchema,
  createTicketTierSchema,
  eventDtoSchema,
  eventPosterUrlSchema,
  externalEventLocationInputSchema,
  externalVenueContactSchema,
  eventMediaSchema,
  posterUploadUrlDtoSchema,
  promoterAssignmentDtoSchema,
  promoCodeDtoSchema,
  ticketTierDtoSchema,
  updateTicketTierLimitsSchema,
  updateEventSchema,
} from '@c1rcle/contracts';

import { apiClient } from '@/lib/api/client';
import { validateEventMedia } from '@/lib/events/event-media';
import { promoRequestsFromDraft } from '@/lib/events/event-promo-codes';
import { eventEndAtFromDraft, eventStartAtFromDraft } from '@/lib/events/event-time';
import { uploadToSignedUrl } from '@/lib/onboarding/uploadToSignedUrl';

import type { EventEditorDraft } from '@/data/partner-data-source';
import type {
  EventDto,
  SlotRequestEventDraft,
  TicketTierDto,
  UpdateEventInput,
  UpdateTicketTierLimitsRequest,
} from '@c1rcle/contracts';

export { eventEndAtFromDraft, eventStartAtFromDraft } from '@/lib/events/event-time';

/** Builds the validated snapshot the Venue sees and the server publishes on approval. */
export async function buildSlotRequestEventDraft(
  organizationId: string,
  draft: EventEditorDraft,
  startAt: string,
  endAt: string,
): Promise<SlotRequestEventDraft> {
  const venueId = draft.venueId.trim();
  if (!venueId) throw new Error('Choose a C1RCLE Venue before requesting a slot.');

  const mediaErrors = validateEventMedia(draft);
  if (mediaErrors.length) throw new Error(mediaErrors.join(' '));
  const promoRequests = promoRequestsFromDraft(draft);
  const imageUrl = await resolvePosterImageUrl(organizationId, draft);
  const media = await resolveEventMedia(organizationId, draft);
  const paidTierIds = new Set(
    draft.ticketTiers.filter((tier) => tier.accessType !== 'RSVP').map((tier) => tier.id),
  );
  const hasPaidTiers = paidTierIds.size > 0;
  const event = createEventSchema.parse({
    venueId,
    title: draft.name.trim(),
    summary: draft.description.trim().slice(0, 1000),
    description: draft.description.trim(),
    imageUrl,
    ...(media ? { media } : {}),
    startAt,
    endAt,
    visibilityMode: draft.visibilityMode ?? 'public',
    addressDisclosure:
      draft.addressDisclosure ??
      (draft.visibilityMode === 'code' || draft.visibilityMode === 'invited' ? 'hidden' : 'public'),
    tags: [...new Set([...draft.genres, ...draft.artists])].slice(0, 50),
    compensation:
      hasPaidTiers && draft.selectedPromoterIds.length
        ? {
            model: draft.compensation,
            globalRatePercent:
              draft.compensation === 'standard' ? Math.round(draft.commissionRate) : null,
            tierRates:
              draft.compensation === 'custom'
                ? Object.fromEntries(
                    Object.entries(draft.tierCommissions ?? {}).filter(([id]) =>
                      paidTierIds.has(id),
                    ),
                  )
                : {},
            salaryAmountPaise:
              draft.compensation === 'salary' ? Math.round((draft.salaryAmount ?? 0) * 100) : null,
            salaryPeriod: draft.compensation === 'salary' ? draft.salaryPeriod : null,
            salaryNotes: draft.compensation === 'salary' ? draft.salaryNotes || null : null,
          }
        : null,
  });
  return {
    event: { ...event, venueId },
    tiers: draft.ticketTiers.map((tier) => {
      const isRsvp = tier.accessType === 'RSVP';
      return {
        localId: tier.id,
        command: createTicketTierSchema.parse({
          name: tier.name.trim(),
          ...(!isRsvp ? { priceInPaise: Math.round(tier.price * 100) } : {}),
          ...(!isRsvp && (tier.coverAmountPaise ?? 0) > 0
            ? { coverAmountPaise: tier.coverAmountPaise }
            : {}),
          quantity: tier.quantity,
          ...(!isRsvp && tier.accessMode ? { accessMode: tier.accessMode } : {}),
          ...(tier.accessType ? { accessType: tier.accessType } : {}),
          ...(tier.audienceType ? { audienceType: tier.audienceType } : {}),
          ...(tier.guestCount ? { guestCount: tier.guestCount } : {}),
          ...(!isRsvp && tier.admissionMode ? { admissionMode: tier.admissionMode } : {}),
          ...(!isRsvp && tier.doorPrice != null
            ? { doorPriceInPaise: Math.round(tier.doorPrice * 100) }
            : {}),
          ...(!isRsvp
            ? {
                pricingPhases: (tier.pricingPhases ?? []).map((phase) => ({
                  id: phase.id,
                  name: phase.name.trim() || `Phase ${phase.id}`,
                  priceInPaise: Math.round(phase.priceInPaise),
                  ...pricingPhaseWindowFromDraft(draft, phase),
                  quantity: phase.quantity ?? null,
                })),
              }
            : {}),
          ...(tier.benefits ? { benefits: [...tier.benefits] } : {}),
          ...(tier.minAge != null ? { minAge: tier.minAge } : {}),
          ...(tier.maxAge != null ? { maxAge: tier.maxAge } : {}),
          ...(tier.minPerOrder != null ? { minPerOrder: tier.minPerOrder } : {}),
          ...(tier.maxPerUser != null ? { maxPerUser: tier.maxPerUser } : {}),
          ...(tier.tableConfig ? { tableConfig: tier.tableConfig } : {}),
          ...(!isRsvp && tier.commissionEligible != null
            ? { commissionEligible: tier.commissionEligible }
            : {}),
          maxPerOrder: tier.maxPerOrder ?? (isRsvp ? 1 : 10),
        }),
      };
    }),
    promotions: promoRequests,
    promoters: draft.selectedPromoterIds.map((promoterId) =>
      assignPromoterSchema.parse({
        promoterId,
        eligibleTierIds: draft.ticketTiers
          .filter(
            (tier) =>
              tier.accessType !== 'RSVP' && tier.price > 0 && tier.commissionEligible !== false,
          )
          .map((tier) => tier.id),
        ratePercent:
          hasPaidTiers && draft.compensation === 'standard' ? Math.round(draft.commissionRate) : 0,
        ...(draft.compensation === 'custom'
          ? {
              tierRates: Object.fromEntries(
                Object.entries(draft.promoterOverrides?.[promoterId] ?? draft.tierCommissions ?? {})
                  .filter(([localTierId]) => paidTierIds.has(localTierId))
                  .map(([localTierId, rate]) => [localTierId, { ratePercent: rate, flatPaise: 0 }]),
              ),
            }
          : {}),
      }),
    ),
  };
}

/**
 * Publishes a venue event end-to-end (create event → tiers → review → publish).
 *
 * B2: `idempotencyKey` is minted ONCE per user intent by the flow (editor
 * component) and reused across retries of the same publish. Every write here
 * derives its `Idempotency-Key` from it, so a retry after a partial failure
 * replays the same key at each step instead of minting fresh ones and
 * duplicating the event. The fallback mint keeps legacy callers working but
 * MUST NOT be used by a retrying caller.
 */
export async function publishVenueEvent(
  organizationId: string,
  draft: EventEditorDraft,
  reservationOrKey?:
    | {
        readonly slotRequestId: string;
        readonly startAt: string;
        readonly endAt: string;
      }
    | string,
  options: {
    /** Called once the event row exists, so a caller can remove it if a later step fails. */
    readonly onEventCreated?: (eventId: string) => void;
  } = {},
): Promise<EventDto> {
  const promoRequests = promoRequestsFromDraft(draft);
  const mediaErrors = validateEventMedia(draft);
  if (mediaErrors.length) throw new Error(mediaErrors.join(' '));
  const slotReservation = typeof reservationOrKey === 'string' ? undefined : reservationOrKey;
  const idempotencyKey = typeof reservationOrKey === 'string' ? reservationOrKey : undefined;
  const startAt = slotReservation?.startAt ?? eventStartAtFromDraft(draft);
  if (!startAt) throw new Error('Enter a valid event date and start time.');

  // Stable across retries for an accepted reservation: if a network failure
  // happens midway through tier creation/publish, each completed command is
  // replayed instead of producing a second event or catalog row.
  const workflowId = slotReservation
    ? `host-slot-${slotReservation.slotRequestId}`
    : (idempotencyKey ?? crypto.randomUUID());
  const paidTierIds = new Set(
    draft.ticketTiers.filter((tier) => tier.accessType !== 'RSVP').map((tier) => tier.id),
  );
  const hasPaidTiers = paidTierIds.size > 0;
  const commandHeaders = (suffix: string) => ({
    'x-organization-id': organizationId,
    'Idempotency-Key': `${workflowId}-${suffix}`,
  });

  const imageUrl = await resolvePosterImageUrl(organizationId, draft);
  const media = await resolveEventMedia(organizationId, draft);
  const event = await apiClient.post({
    path: `/api/v2/organizations/${encodeURIComponent(organizationId)}/events`,
    body: createEventSchema.parse({
      ...(draft.externalVenue
        ? {
            externalLocation: {
              name: draft.externalVenue.name,
              address: draft.externalVenue.address,
              ...(draft.externalVenue.city ? { city: draft.externalVenue.city } : {}),
              ...(draft.externalVenue.region ? { region: draft.externalVenue.region } : {}),
              ...(draft.externalVenue.postalCode
                ? { postalCode: draft.externalVenue.postalCode }
                : {}),
              ...(draft.externalVenue.country ? { country: draft.externalVenue.country } : {}),
              ...(draft.externalVenue.mapUrl ? { mapUrl: draft.externalVenue.mapUrl } : {}),
              contact: {
                managerName: draft.externalVenue.managerName,
                phone: draft.externalVenue.managerPhone,
                ...(draft.externalVenue.managerEmail
                  ? { email: draft.externalVenue.managerEmail }
                  : {}),
              },
            },
          }
        : { venueId: draft.venueId }),
      ...(slotReservation ? { slotRequestId: slotReservation.slotRequestId } : {}),
      title: draft.name.trim(),
      summary: draft.description.trim().slice(0, 1000),
      description: draft.description.trim(),
      imageUrl,
      ...(media ? { media } : {}),
      startAt,
      endAt: slotReservation?.endAt ?? eventEndAtFromDraft(draft),
      visibilityMode: draft.visibilityMode ?? 'public',
      addressDisclosure:
        draft.addressDisclosure ??
        (draft.visibilityMode === 'code' || draft.visibilityMode === 'invited'
          ? 'hidden'
          : 'public'),
      tags: [...new Set([...draft.genres, ...draft.artists])].slice(0, 50),
      compensation:
        hasPaidTiers && draft.selectedPromoterIds.length
          ? {
              model: draft.compensation,
              globalRatePercent:
                draft.compensation === 'standard' ? Math.round(draft.commissionRate) : null,
              tierRates:
                draft.compensation === 'custom'
                  ? Object.fromEntries(
                      Object.entries(draft.tierCommissions ?? {}).filter(([id]) =>
                        paidTierIds.has(id),
                      ),
                    )
                  : {},
              salaryAmountPaise:
                draft.compensation === 'salary'
                  ? Math.round((draft.salaryAmount ?? 0) * 100)
                  : null,
              salaryPeriod: draft.compensation === 'salary' ? draft.salaryPeriod : null,
              salaryNotes: draft.compensation === 'salary' ? draft.salaryNotes || null : null,
            }
          : null,
    }),
    schema: eventDtoSchema,
    headers: commandHeaders('event'),
  });
  options.onEventCreated?.(event.id);

  const serverTierIds = new Map<string, string>();
  for (const [index, tier] of draft.ticketTiers.entries()) {
    const isRsvp = tier.accessType === 'RSVP';

    const createdTier = await apiClient.post({
      path: `/api/v2/events/${encodeURIComponent(event.id)}/ticket-tiers`,
      body: createTicketTierSchema.parse({
        name: tier.name.trim(),
        ...(!isRsvp ? { priceInPaise: Math.round(tier.price * 100) } : {}),
        ...(!isRsvp && (tier.coverAmountPaise ?? 0) > 0
          ? { coverAmountPaise: tier.coverAmountPaise }
          : {}),
        quantity: tier.quantity,
        ...(!isRsvp && tier.accessMode ? { accessMode: tier.accessMode } : {}),
        ...(tier.accessType ? { accessType: tier.accessType } : {}),
        ...(tier.audienceType ? { audienceType: tier.audienceType } : {}),
        ...(tier.guestCount ? { guestCount: tier.guestCount } : {}),
        ...(!isRsvp && tier.admissionMode ? { admissionMode: tier.admissionMode } : {}),
        ...(!isRsvp && tier.doorPrice != null
          ? { doorPriceInPaise: Math.round(tier.doorPrice * 100) }
          : {}),
        ...(!isRsvp
          ? {
              pricingPhases: (tier.pricingPhases ?? []).map((phase) => ({
                id: phase.id,
                name: phase.name.trim() || `Phase ${phase.id}`,
                priceInPaise: Math.round(phase.priceInPaise),
                ...pricingPhaseWindowFromDraft(draft, phase),
                quantity: phase.quantity ?? null,
              })),
            }
          : {}),
        ...(tier.benefits ? { benefits: [...tier.benefits] } : {}),
        ...(tier.minAge != null ? { minAge: tier.minAge } : {}),
        ...(tier.maxAge != null ? { maxAge: tier.maxAge } : {}),
        ...(tier.minPerOrder != null ? { minPerOrder: tier.minPerOrder } : {}),
        ...(tier.maxPerUser != null ? { maxPerUser: tier.maxPerUser } : {}),
        ...(tier.tableConfig ? { tableConfig: tier.tableConfig } : {}),
        ...(!isRsvp && tier.commissionEligible != null
          ? { commissionEligible: tier.commissionEligible }
          : {}),
        maxPerOrder: tier.maxPerOrder ?? (isRsvp ? 1 : 10),
      }),
      schema: ticketTierDtoSchema,
      headers: commandHeaders(`tier-${String(index)}`),
    });
    serverTierIds.set(tier.id, createdTier.id);
  }

  for (const [index, promo] of promoRequests.entries()) {
    await apiClient.post({
      path: `/api/v2/events/${encodeURIComponent(event.id)}/promo-codes`,
      body: promo,
      schema: promoCodeDtoSchema,
      headers: commandHeaders(`promo-${String(index)}`),
    });
  }

  // The editor stores compensation by its local tier ids, while the API
  // creates authoritative tier ids. Resolve that boundary before publishing;
  // otherwise publish validation rejects every custom commission.
  if (event.compensation?.model === 'custom') {
    const tierRates = Object.fromEntries(
      Object.entries(event.compensation.tierRates)
        .filter(([localTierId]) => paidTierIds.has(localTierId))
        .map(([localTierId, rate]) => {
          const serverTierId = serverTierIds.get(localTierId);
          if (!serverTierId) throw new Error(`Commission tier ${localTierId} was not created.`);
          return [serverTierId, rate];
        }),
    );
    const updatedEvent = await apiClient.patch({
      path: `/api/v2/events/${encodeURIComponent(event.id)}`,
      body: updateEventSchema.parse({
        compensation: { ...event.compensation, tierRates },
      }),
      schema: eventDtoSchema,
      headers: { ...commandHeaders('compensation'), 'If-Match': String(event.version) },
    });
    // Keep the authoritative version for the rest of the workflow response.
    Object.assign(event, updatedEvent);
  }

  for (const [index, promoterId] of draft.selectedPromoterIds.entries()) {
    await apiClient.post({
      path: `/api/v2/events/${encodeURIComponent(event.id)}/promoter-assignments`,
      body: assignPromoterSchema.parse({
        promoterId,
        ratePercent:
          hasPaidTiers && draft.compensation === 'standard' ? Math.round(draft.commissionRate) : 0,
        ...(draft.compensation === 'custom'
          ? {
              tierRates: Object.fromEntries(
                Object.entries(draft.promoterOverrides?.[promoterId] ?? draft.tierCommissions ?? {})
                  .filter(([localTierId]) => paidTierIds.has(localTierId))
                  .map(([localTierId, rate]) => {
                    const serverTierId = serverTierIds.get(localTierId);
                    if (!serverTierId)
                      throw new Error(`Commission tier ${localTierId} was not created.`);
                    return [serverTierId, { ratePercent: rate, flatPaise: 0 }];
                  }),
              ),
            }
          : {}),
      }),
      schema: promoterAssignmentDtoSchema,
      headers: commandHeaders(`promoter-${String(index)}`),
    });
  }

  // External locations enter the Admin review queue. They remain non-public;
  // only the Host may publish after an Admin approves the location.
  if (draft.externalVenue) return event;

  await apiClient.post({
    path: `/api/v2/events/${encodeURIComponent(event.id)}/review`,
    schema: eventDtoSchema,
    headers: commandHeaders('review'),
  });

  return apiClient.post({
    path: `/api/v2/events/${encodeURIComponent(event.id)}/publish`,
    schema: eventDtoSchema,
    headers: commandHeaders('publish'),
  });
}

export async function updatePartnerEventDetails(
  organizationId: string,
  eventId: string,
  version: number,
  changes: UpdateEventInput,
): Promise<EventDto> {
  return apiClient.patch({
    path: `/api/v2/events/${encodeURIComponent(eventId)}`,
    body: updateEventSchema.parse(changes),
    schema: eventDtoSchema,
    headers: {
      'x-organization-id': organizationId,
      'If-Match': String(version),
      'Idempotency-Key': crypto.randomUUID(),
    },
  });
}

export async function resubmitExternalVenue(
  organizationId: string,
  eventId: string,
  submission: unknown,
): Promise<EventDto> {
  return apiClient.post({
    path: `/api/v2/events/${encodeURIComponent(eventId)}/external-location/resubmit`,
    body: externalEventLocationInputSchema.parse(submission),
    schema: eventDtoSchema,
    headers: { 'x-organization-id': organizationId, 'Idempotency-Key': crypto.randomUUID() },
  });
}

export async function loadExternalVenueContact(organizationId: string, eventId: string) {
  return apiClient.get({
    path: `/api/v2/events/${encodeURIComponent(eventId)}/external-location/contact`,
    schema: externalVenueContactSchema,
    headers: { 'x-organization-id': organizationId },
  });
}

export async function continueApprovedExternalEvent(
  organizationId: string,
  eventId: string,
  intentKey: string,
): Promise<EventDto> {
  await apiClient.post({
    path: `/api/v2/events/${encodeURIComponent(eventId)}/review`,
    schema: eventDtoSchema,
    headers: {
      'x-organization-id': organizationId,
      'Idempotency-Key': `${intentKey}-review`,
    },
  });
  return apiClient.post({
    path: `/api/v2/events/${encodeURIComponent(eventId)}/publish`,
    schema: eventDtoSchema,
    headers: {
      'x-organization-id': organizationId,
      'Idempotency-Key': `${intentKey}-publish`,
    },
  });
}

export async function updatePartnerEventTicketLimit(
  organizationId: string,
  eventId: string,
  tierId: string,
  version: number,
  changes: UpdateTicketTierLimitsRequest,
  idempotencyKey = crypto.randomUUID(),
): Promise<TicketTierDto> {
  return apiClient.patch({
    path: `/api/v2/events/${encodeURIComponent(eventId)}/ticket-tiers/${encodeURIComponent(tierId)}`,
    body: updateTicketTierLimitsSchema.parse(changes),
    schema: ticketTierDtoSchema,
    headers: {
      'x-organization-id': organizationId,
      'If-Match': String(version),
      'Idempotency-Key': idempotencyKey,
    },
  });
}

export async function cancelPartnerEvent(
  organizationId: string,
  eventId: string,
  reason: string,
  idempotencyKey = crypto.randomUUID(),
): Promise<EventDto> {
  return apiClient.post({
    path: `/api/v2/events/${encodeURIComponent(eventId)}/cancel`,
    body: cancelEventSchema.parse({ reason: reason.trim() }),
    schema: eventDtoSchema,
    headers: {
      'x-organization-id': organizationId,
      'Idempotency-Key': idempotencyKey,
    },
  });
}

/**
 * Takes a published or sales-paused event off sale and back to draft. The
 * server refuses when guests already hold tickets; that event must be cancelled.
 */
export async function unpublishPartnerEvent(
  organizationId: string,
  eventId: string,
  idempotencyKey = crypto.randomUUID(),
): Promise<EventDto> {
  return apiClient.post({
    path: `/api/v2/events/${encodeURIComponent(eventId)}/unpublish`,
    schema: eventDtoSchema,
    headers: {
      'x-organization-id': organizationId,
      'Idempotency-Key': idempotencyKey,
    },
  });
}

/** Deletes a draft or in-review event. The server returns no body or the deleted event. */
export async function deletePartnerEvent(
  organizationId: string,
  eventId: string,
  idempotencyKey = crypto.randomUUID(),
): Promise<void> {
  await apiClient.delete({
    path: `/api/v2/events/${encodeURIComponent(eventId)}`,
    schema: z.unknown(),
    headers: {
      'x-organization-id': organizationId,
      'Idempotency-Key': idempotencyKey,
    },
  });
}

/**
 * Pricing phases are entered in the editor as `DD-MM` partial dates, which the
 * wire contract resolves to full ISO instants. Build the window in the event's
 * year — it opens at `00:00:00.000Z` on the start date and closes at
 * `00:00:00.000Z` the day after the end date (end-exclusive, matching the
 * backend catalog fixtures).
 */
function pricingPhaseWindowFromDraft(
  draft: Pick<EventEditorDraft, 'date'>,
  phase: { readonly startDate: string; readonly endDate: string },
): { startsAt: string; endsAt: string } {
  const year = Number(draft.date.slice(0, 4));
  const resolveDay = (ddmm: string): Date => {
    const [dayPart, monthPart] = ddmm.split('-');
    const day = Number(dayPart);
    const month = Number(monthPart);
    if (
      !/^\d{2}-\d{2}$/.test(ddmm) ||
      !Number.isInteger(month) ||
      !Number.isInteger(day) ||
      month < 1 ||
      month > 12 ||
      day < 1 ||
      day > 31
    ) {
      throw new Error('Enter valid pricing phase dates (DD-MM).');
    }
    const instant = new Date(Date.UTC(year, month - 1, day));
    if (instant.getUTCMonth() !== month - 1 || instant.getUTCDate() !== day) {
      throw new Error('Enter valid pricing phase dates (DD-MM).');
    }
    return instant;
  };

  const startsAt = `${resolveDay(phase.startDate).toISOString().slice(0, 10)}T00:00:00.000Z`;
  const close = resolveDay(phase.endDate);
  close.setUTCDate(close.getUTCDate() + 1);
  return { startsAt, endsAt: close.toISOString() };
}

type PosterContentType = 'image/jpeg' | 'image/png' | 'image/webp';

const POSTER_MAX_BYTES = 5 * 1024 * 1024;

function requireGuestReachablePosterUrl(value: string): string {
  const parsed = eventPosterUrlSchema.safeParse(value);
  if (!parsed.success) {
    throw new Error(
      'Upload the poster image or use a public HTTPS URL; localhost links are not allowed.',
    );
  }
  return parsed.data;
}

function posterExtension(draft: Pick<EventEditorDraft, 'artwork'>): string {
  return draft.artwork.alt?.toLowerCase().split('.').pop() ?? '';
}

function posterContentType(draft: Pick<EventEditorDraft, 'artwork'>): PosterContentType {
  switch (posterExtension(draft)) {
    case 'png':
      return 'image/png';
    case 'webp':
      return 'image/webp';
    default:
      return 'image/jpeg';
  }
}

export async function resolveEventMedia(
  organizationId: string,
  draft: Pick<EventEditorDraft, 'media'>,
) {
  if (!draft.media) return undefined;
  const gallery = [];
  for (const artwork of draft.media.gallery) {
    const url = await resolvePosterImageUrl(organizationId, { artwork });
    if (!url) throw new Error('Choose a valid gallery image.');
    gallery.push({ url, alt: artwork.alt ?? '' });
  }
  const spotlights = [];
  for (const feature of draft.media.spotlights) {
    const imageUrl = feature.artwork
      ? await resolvePosterImageUrl(organizationId, { artwork: feature.artwork })
      : null;
    spotlights.push({
      id: feature.id,
      title: feature.title.trim(),
      description: feature.description,
      link: feature.link || null,
      imageUrl,
      startTime: feature.startTime || null,
      endTime: feature.endTime || null,
    });
  }
  return eventMediaSchema.parse({
    titleFont: draft.media.titleFont,
    youtubeUrl: draft.media.youtubeUrl || null,
    gallery,
    spotlights,
  });
}

async function resolvePosterImageUrl(
  organizationId: string,
  draft: Pick<EventEditorDraft, 'artwork'>,
): Promise<string | null> {
  if (draft.artwork.type !== 'image' || !draft.artwork.value) return null;

  if (/^https?:\/\//i.test(draft.artwork.value)) {
    return requireGuestReachablePosterUrl(draft.artwork.value);
  }

  if (!draft.artwork.value.startsWith('blob:')) {
    if (draft.artwork.value.startsWith('/')) {
      const origin =
        typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3001';
      return requireGuestReachablePosterUrl(`${origin}${draft.artwork.value}`);
    }
    return null;
  }

  let blob: Blob;
  if (draft.artwork.file instanceof Blob) {
    blob = draft.artwork.file;
  } else {
    const response = await globalThis.fetch(draft.artwork.value);
    blob = await response.blob();
  }

  if (blob.size === 0 || blob.size > POSTER_MAX_BYTES) {
    throw new Error('Poster must be under 5MB. Please choose a smaller image.');
  }

  let contentType: PosterContentType = 'image/jpeg';
  if (blob.type === 'image/png') {
    contentType = 'image/png';
  } else if (blob.type === 'image/webp') {
    contentType = 'image/webp';
  } else if (blob.type === 'image/jpeg' || blob.type === 'image/jpg') {
    contentType = 'image/jpeg';
  } else {
    contentType = posterContentType(draft);
  }

  const grant = await apiClient.post({
    path: `/api/v2/organizations/${encodeURIComponent(organizationId)}/poster/upload-url`,
    body: { contentType },
    schema: posterUploadUrlDtoSchema,
    headers: { 'x-organization-id': organizationId },
  });

  const ext = contentType.split('/')[1] ?? 'jpg';
  const fileName = draft.artwork.alt?.includes('.') ? draft.artwork.alt : `poster.${ext}`;

  const file = new File([blob], fileName, { type: contentType });
  const publicUrl = requireGuestReachablePosterUrl(grant.publicUrl);
  await uploadToSignedUrl(grant.uploadUrl, grant.headers, file);
  return publicUrl;
}

/** Explicit lifecycle commands retain event history and the server's accepted-slot validation. */
export async function changePartnerEventLifecycle(
  organizationId: string,
  eventId: string,
  command:
    | { action: 'postpone'; reason: string }
    | {
        action: 'reschedule';
        startAt: string;
        endAt?: string | null;
        slotRequestId?: string;
        venueId?: string;
        expectedVersion: number;
      },
  idempotencyKey: string,
): Promise<EventDto> {
  return apiClient.post({
    path: `/api/v2/events/${encodeURIComponent(eventId)}/lifecycle`,
    body: command,
    schema: eventDtoSchema,
    headers: { 'x-organization-id': organizationId, 'Idempotency-Key': idempotencyKey },
  });
}
