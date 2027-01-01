'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';

import { PageContainer } from '@/components/partner-v3/PagePrimitives';
import { describeApiError } from '@/lib/api/describe-error';
import { continueApprovedExternalEvent } from '@/lib/events/venue-event-repository';

import { CancelEventControl } from './CancelEventControl';
import { ConnectedEventSummary } from './ConnectedEventSummary';
import { EventLifecycleActions } from './EventLifecycleActions';
import { EventPublicationControls } from './EventPublicationControls';

import type { EventAnalyticsDto, EventOperationsDto, TicketTierDto } from '@c1rcle/contracts';

export function ConnectedPartnerEventScreen({
  event,
  analytics,
  tiers,
  organizationId,
  showEventHeader = true,
  studio = 'host',
}: {
  readonly event: EventOperationsDto;
  readonly analytics?: EventAnalyticsDto;
  readonly tiers?: readonly TicketTierDto[];
  readonly organizationId: string;
  readonly studio?: string;
  readonly showEventHeader?: boolean;
}) {
  const router = useRouter();
  const [externalSubmissionBusy, setExternalSubmissionBusy] = useState(false);
  const [externalSubmissionError, setExternalSubmissionError] = useState<string | null>(null);
  const externalSubmissionKey = useRef<string | null>(null);
  return (
    <PageContainer>
      <main className="mx-auto max-w-6xl py-7 text-stone-100">
        {analytics && tiers ? <ConnectedEventSummary analytics={analytics} tiers={tiers} /> : null}
        <section className="mt-2 rounded-2xl border border-white/15 bg-neutral-950 p-7">
          {showEventHeader ? <h1 className="text-2xl font-bold">{event.title}</h1> : null}
          {showEventHeader ? (
            <p className="mt-2 text-stone-300">
              {event.venueName ?? (event.venueId ? 'Venue name unavailable' : 'Not specified')}
            </p>
          ) : null}
          <h2 className="mt-5 text-xl font-bold">Event overview</h2>
          {studio === 'host' && event.externalLocation ? (
            <section
              aria-label="External venue approval"
              className="mt-4 rounded-xl border border-white/10 p-4"
            >
              {event.externalVenueReviewStatus === 'pending' ? (
                <p role="status" className="text-sm text-amber-200">
                  External venue awaiting C1RCLE review. The event cannot be published until the
                  location is approved.
                </p>
              ) : null}
              {event.externalVenueReviewStatus === 'rejected' ? (
                <p role="status" className="text-sm text-amber-200">
                  External venue changes are required. Open event details to resubmit the location.
                </p>
              ) : null}
              {event.externalVenueReviewStatus === 'approved' && event.status === 'draft' ? (
                <>
                  <p className="text-sm text-emerald-200">
                    External venue approved. Submit the event to publish it.
                  </p>
                  <button
                    type="button"
                    className="mt-3 rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                    disabled={externalSubmissionBusy}
                    onClick={() => {
                      setExternalSubmissionBusy(true);
                      setExternalSubmissionError(null);
                      externalSubmissionKey.current ??= crypto.randomUUID();
                      void continueApprovedExternalEvent(
                        organizationId,
                        event.id,
                        externalSubmissionKey.current,
                      )
                        .then(() => {
                          externalSubmissionKey.current = null;
                          router.refresh();
                        })
                        .catch((cause: unknown) => {
                          setExternalSubmissionError(
                            describeApiError(cause, 'The event could not be submitted.'),
                          );
                        })
                        .finally(() => {
                          setExternalSubmissionBusy(false);
                        });
                    }}
                  >
                    {externalSubmissionBusy ? 'Submitting…' : 'Submit approved event'}
                  </button>
                </>
              ) : null}
              {externalSubmissionError ? (
                <p role="alert" className="mt-3 text-sm text-red-300">
                  {externalSubmissionError}
                </p>
              ) : null}
            </section>
          ) : null}
          {event.summary ? <p className="mt-3 leading-7">{event.summary}</p> : null}
          {event.description && event.description !== event.summary ? (
            <p className="mt-3 whitespace-pre-wrap leading-7">{event.description}</p>
          ) : null}
          {showEventHeader ? (
            <dl className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <dt className="text-stone-400">Venue</dt>
                <dd>
                  {event.venueName ?? (event.venueId ? 'Venue name unavailable' : 'Not specified')}
                </dd>
              </div>
              <div>
                <dt className="text-stone-400">Tickets sold</dt>
                <dd>
                  {event.salesCountComplete
                    ? event.ticketsSold.toLocaleString('en-IN')
                    : `At least ${event.ticketsSold.toLocaleString('en-IN')}`}
                </dd>
              </div>
              <div>
                <dt className="text-stone-400">Room capacity</dt>
                <dd>{event.capacity?.toLocaleString('en-IN') ?? 'Not set'}</dd>
              </div>
              <div>
                <dt className="text-stone-400">Current starting price</dt>
                <dd>
                  {event.isFree
                    ? 'Free'
                    : event.currentStartingPricePaise == null
                      ? 'No active price'
                      : new Intl.NumberFormat('en-IN', {
                          style: 'currency',
                          currency: 'INR',
                        }).format(event.currentStartingPricePaise / 100)}
                </dd>
              </div>
              <div>
                <dt className="text-stone-400">Base price</dt>
                <dd>
                  {event.isFree
                    ? 'Free'
                    : event.startingPricePaise === null
                      ? 'Not set'
                      : new Intl.NumberFormat('en-IN', {
                          style: 'currency',
                          currency: 'INR',
                        }).format(event.startingPricePaise / 100)}
                </dd>
              </div>
            </dl>
          ) : null}
          <div className="mt-6 flex flex-wrap items-start gap-3 border-t border-white/15 pt-5">
            <EventLifecycleActions
              key={`${event.id}:${String(event.version)}`}
              event={event}
              organizationId={organizationId}
              studio={studio === 'venue' ? 'venue' : 'host'}
            />
            <EventPublicationControls
              event={event}
              organizationId={organizationId}
              eventsHref={`/partner/${studio === 'venue' ? 'venue' : 'host'}/events`}
            />
            <CancelEventControl event={event} organizationId={organizationId} />
          </div>
        </section>
      </main>
    </PageContainer>
  );
}
