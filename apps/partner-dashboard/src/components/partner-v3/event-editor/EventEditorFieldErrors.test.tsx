import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it } from 'vitest';

import { eventMediaIssues } from '@/lib/events/event-media';
import { promoDraftIssues } from '@/lib/events/event-promo-codes';

import {
  compensationIssues,
  scheduleIssues,
  ticketDraftIssues,
  ticketField,
} from './event-step-issues';
import { EventAdvancedSettings, EventDateTimeSection, TicketTierEditor } from './EventEditorParts';
import { EventMediaStep } from './EventMediaStep';

import type { EventEditorDraft, EventEditorTicketTier } from '@/data/partner-data-source';

const paidTier = (values: Partial<EventEditorTicketTier> = {}): EventEditorTicketTier => ({
  id: 'tier-1',
  name: 'General',
  price: 1000,
  quantity: 100,
  accessType: 'ENTRY',
  ...values,
});

function draftWith(values: Partial<EventEditorDraft>): EventEditorDraft {
  return {
    name: 'Night',
    description: '',
    date: '',
    dateLabel: '',
    time: '',
    venueId: '',
    ticketTiers: [paidTier()],
    selectedPromoterIds: [],
    promoCodes: [],
    compensation: 'standard',
    commissionRate: 10,
    ...values,
  } as EventEditorDraft;
}

describe('step field issues', () => {
  it('ties each ticket problem to the tier field that caused it', () => {
    const issues = ticketDraftIssues(
      draftWith({ ticketTiers: [paidTier({ name: '', price: 0, quantity: 0 })] }),
    );
    expect(issues.map((issue) => issue.field)).toEqual([
      ticketField('tier-1', 'name'),
      ticketField('tier-1', 'price'),
      ticketField('tier-1', 'quantity'),
    ]);
    expect(ticketDraftIssues(draftWith({ ticketTiers: [] }))).toEqual([
      { field: 'ticket-tiers', message: 'Add at least one ticket tier.' },
    ]);
  });

  it('flags only the repeated tier when two tiers share a name', () => {
    const tiers = [paidTier(), paidTier({ id: 'tier-2', name: ' GENERAL ' })];
    expect(ticketDraftIssues(draftWith({ ticketTiers: tiers }))).toEqual([
      {
        field: ticketField('tier-2', 'name'),
        message: 'A ticket tier named "GENERAL" already exists. Use a different name.',
      },
    ]);
  });

  it('points schedule, promo, compensation and media problems at their fields', () => {
    expect(scheduleIssues(draftWith({ date: '' }))[0]?.field).toBe('event-calendar');
    expect(scheduleIssues(draftWith({ date: '2000-01-01' }), true)).toEqual([
      { field: 'event-calendar', message: 'Choose today or a future date.' },
    ]);
    expect(
      scheduleIssues(draftWith({ date: '2000-01-01' })).some(
        (issue) => issue.field === 'event-calendar',
      ),
    ).toBe(false);
    expect(
      promoDraftIssues({
        promoCodes: [''],
        promoCodeSettings: [
          {
            id: 'p1',
            code: '',
            discountType: 'percent',
            discountValue: 0,
            quantity: null,
            endsAt: '',
            fundingOwner: 'venue',
          },
        ],
      }).map((issue) => issue.field),
    ).toEqual(['promo-p1-code', 'promo-p1-discount']);
    expect(
      compensationIssues(draftWith({ selectedPromoterIds: ['promoter-1'], commissionRate: 150 }))[0]
        ?.field,
    ).toBe('global-commission');
    expect(
      eventMediaIssues({
        media: { youtubeUrl: 'http://example.test', gallery: [], spotlights: [] },
      }),
    ).toEqual([{ field: 'media-youtube', message: 'Use a valid HTTPS YouTube link.' }]);
  });
});

describe('field errors render under their fields', () => {
  beforeAll(() => {
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.open = true;
      },
    });
  });

  it('shows a ticket error under its tier row and under the field in the ticket dialog', async () => {
    const user = userEvent.setup();
    const tiers = [paidTier({ price: 0 })];
    render(
      <TicketTierEditor
        tiers={tiers}
        onChange={() => undefined}
        issues={ticketDraftIssues(draftWith({ ticketTiers: tiers }))}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Set a valid price for General.');
    await user.click(screen.getByRole('button', { name: 'Edit General' }));
    const price = screen.getByLabelText('General price');
    expect(price).toHaveAttribute('aria-invalid', 'true');
    expect(price).toHaveAccessibleDescription('Set a valid price for General.');
  });

  it('does not show ticket errors before the step is submitted', () => {
    render(<TicketTierEditor tiers={[paidTier({ price: 0 })]} onChange={() => undefined} />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows the start time error under the time input', () => {
    render(
      <EventDateTimeSection
        months={[
          {
            key: '2026-08',
            label: 'August 2026',
            firstDayOffset: 0,
            daysInMonth: 31,
            days: [{ date: '2026-08-01', day: 1, state: 'available', events: [], slots: [] }],
          },
        ]}
        selectedDate="2026-08-01"
        time="later"
        editorRole="venue"
        onDate={() => undefined}
        onTime={() => undefined}
        onEndTime={() => undefined}
        issues={[{ field: 'event-time', message: 'Enter a valid event start time.' }]}
      />,
    );
    expect(screen.getByLabelText('Start time')).toHaveAccessibleDescription(
      'Enter a valid event start time.',
    );
  });

  it('uses time inputs and shows the end time error under the end time input', () => {
    render(
      <EventDateTimeSection
        months={[
          {
            key: '2026-08',
            label: 'August 2026',
            firstDayOffset: 0,
            daysInMonth: 31,
            days: [{ date: '2026-08-01', day: 1, state: 'available', events: [], slots: [] }],
          },
        ]}
        selectedDate="2026-08-01"
        time="9:00 PM"
        endTime="1:00 AM"
        editorRole="venue"
        onDate={() => undefined}
        onTime={() => undefined}
        onEndTime={() => undefined}
        issues={[{ field: 'event-end-time', message: 'Enter a valid event end time.' }]}
      />,
    );
    expect(screen.getByLabelText('Start time')).toHaveAttribute('type', 'time');
    expect(screen.getByLabelText('Start time')).toHaveValue('21:00');
    expect(screen.getByLabelText('End time (optional)')).toHaveValue('01:00');
    expect(screen.getByLabelText('End time (optional)')).toHaveAccessibleDescription(
      'Enter a valid event end time.',
    );
  });

  it('shows promo code and YouTube errors under their inputs', () => {
    const draft = draftWith({
      promoCodes: [''],
      promoCodeSettings: [
        {
          id: 'p1',
          code: 'EARLY',
          discountType: 'percent',
          discountValue: 0,
          quantity: null,
          endsAt: '',
          fundingOwner: 'venue',
        },
      ],
      media: { youtubeUrl: 'https://attacker.test/video', gallery: [], spotlights: [] },
    });
    const { unmount } = render(
      <EventAdvancedSettings
        draft={draft}
        update={() => undefined}
        issues={promoDraftIssues(draft)}
      />,
    );
    expect(screen.getByLabelText('Promo 1 discount')).toHaveAccessibleDescription(
      'Promo 1: enter a valid discount from 1–100%.',
    );
    expect(screen.getByLabelText('Promo code 1')).not.toHaveAttribute('aria-invalid');
    unmount();
    render(
      <EventMediaStep draft={draft} update={() => undefined} issues={eventMediaIssues(draft)} />,
    );
    expect(screen.getByLabelText('YouTube video (optional)')).toHaveAccessibleDescription(
      'Use a valid HTTPS YouTube link.',
    );
  });
});
