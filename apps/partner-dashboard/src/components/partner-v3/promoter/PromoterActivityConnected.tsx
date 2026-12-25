import { PRODUCT_TIME_ZONE } from '@c1rcle/contracts';

import { PageContainer, PageHeader } from '@/components/partner-v3/PagePrimitives';
import { EmptyState, ErrorState } from '@/components/partner-v3/States';

import type { PromoterActivity as Activity } from '@/lib/events/load-promoter-activity';

const money = (paise: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(paise / 100);

export function PromoterActivityConnected({
  data,
  error,
}: {
  readonly data?: Activity;
  readonly error?: string;
}) {
  return (
    <PageContainer>
      <main className="w-full text-white">
        <PageHeader
          eyebrow="Promoter workspace"
          title="Activity"
          description="Privacy-safe attributed bookings and RSVPs. Guest contact and payment details are not shown."
        />
        {error ? (
          <div className="mt-8">
            <ErrorState title="Activity unavailable" description={error} />
          </div>
        ) : data?.rows.length ? (
          <>
            <div className="mt-8 grid gap-3 sm:hidden">
              {data.rows.map((row) => (
                <article key={row.id} className="rounded-lg border border-white/10 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-medium">{row.eventName}</h2>
                      <p className="mt-1 text-xs text-white/55">
                        {row.bookingReference ?? 'RSVP'} · {row.status.replaceAll('_', ' ')}
                      </p>
                    </div>
                    <p className="text-sm font-semibold">{money(row.attributedTicketValuePaise)}</p>
                  </div>
                  <p className="mt-4 text-xs text-white/60">
                    {row.ticketCount} tickets ·{' '}
                    {new Intl.DateTimeFormat('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                      timeZone: PRODUCT_TIME_ZONE,
                    }).format(new Date(row.attributedAt))}
                  </p>
                </article>
              ))}
            </div>
            <div className="mt-8 hidden overflow-x-auto rounded-lg border border-white/10 sm:block">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-white/10 text-xs text-white/55">
                  <tr>
                    <th className="px-4 py-3 font-medium">Reference</th>
                    <th className="px-4 py-3 font-medium">Event</th>
                    <th className="px-4 py-3 font-medium">Type / status</th>
                    <th className="px-4 py-3 font-medium">Tickets</th>
                    <th className="px-4 py-3 font-medium">Attributed value</th>
                    <th className="px-4 py-3 font-medium">Attributed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {data.rows.map((row) => (
                    <tr key={row.id}>
                      <td className="px-4 py-4 font-medium">{row.bookingReference ?? 'RSVP'}</td>
                      <td className="px-4 py-4">{row.eventName}</td>
                      <td className="px-4 py-4 capitalize">{row.status.replaceAll('_', ' ')}</td>
                      <td className="px-4 py-4">{row.ticketCount}</td>
                      <td className="px-4 py-4">{money(row.attributedTicketValuePaise)}</td>
                      <td className="px-4 py-4 text-white/65">
                        {new Intl.DateTimeFormat('en-IN', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                          timeZone: PRODUCT_TIME_ZONE,
                        }).format(new Date(row.attributedAt))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="mt-8 rounded-lg border border-white/10 px-4">
            <EmptyState
              title="No attributed activity yet"
              description="Bookings and RSVPs made through your referral links will appear here once guests use them."
            />
          </div>
        )}
        {data?.hasMore ? (
          <p className="mt-3 text-xs text-white/55">
            Showing the latest 100 records. Older activity is not included in this view.
          </p>
        ) : null}
      </main>
    </PageContainer>
  );
}
