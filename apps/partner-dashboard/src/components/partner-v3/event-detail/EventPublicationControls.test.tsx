import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { EventPublicationControls } from './EventPublicationControls';

import type { EventOperationsDto } from '@c1rcle/contracts';

const mocks = vi.hoisted(() => ({
  unpublishPartnerEvent: vi.fn(),
  deletePartnerEvent: vi.fn(),
  continueApprovedExternalEvent: vi.fn(),
  refresh: vi.fn(),
  push: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: mocks.refresh, push: mocks.push }),
}));
vi.mock('@/lib/events/venue-event-repository', () => ({
  unpublishPartnerEvent: mocks.unpublishPartnerEvent,
  deletePartnerEvent: mocks.deletePartnerEvent,
  continueApprovedExternalEvent: mocks.continueApprovedExternalEvent,
}));

type Props = Parameters<typeof EventPublicationControls>[0]['event'];
const base: Props = { id: 'evt_1', title: 'Test night', status: 'published' };
const renderControls = (status: EventOperationsDto['status'], extra: Partial<Props> = {}) =>
  render(
    <EventPublicationControls
      event={{ ...base, status, ...extra }}
      organizationId="org_1"
      eventsHref="/partner/host/events"
    />,
  );

describe('EventPublicationControls', () => {
  beforeEach(() => {
    Object.values(mocks).forEach((mock) => {
      mock.mockReset();
    });
  });

  it.each([
    ['published', ['Unpublish event']],
    ['sales_paused', ['Unpublish event']],
    ['draft', ['Publish event', 'Delete event']],
    ['review', ['Delete event']],
  ] as const)('offers the right actions for %s', (status, labels) => {
    renderControls(status);
    const shown = screen.queryAllByRole('button').map((button) => button.textContent);
    expect(shown).toEqual(labels);
  });

  it('renders nothing for a cancelled event', () => {
    const { container } = renderControls('cancelled');
    expect(container).toBeEmptyDOMElement();
  });

  it('leaves an external-location draft to its own submit flow', () => {
    renderControls('draft', { externalLocation: {} as Props['externalLocation'] });
    expect(screen.queryByRole('button', { name: 'Publish event' })).not.toBeInTheDocument();
  });

  it('asks before unpublishing, then refreshes', async () => {
    mocks.unpublishPartnerEvent.mockResolvedValueOnce({});
    renderControls('published');

    fireEvent.click(screen.getByRole('button', { name: 'Unpublish event' }));
    expect(mocks.unpublishPartnerEvent).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm unpublish' }));

    await waitFor(() => {
      expect(mocks.refresh).toHaveBeenCalled();
    });
    expect(mocks.unpublishPartnerEvent).toHaveBeenCalledWith('org_1', 'evt_1', expect.any(String));
  });

  it('shows the server message when unpublish is refused', async () => {
    mocks.unpublishPartnerEvent.mockRejectedValueOnce(
      new Error('Guests have booked this event. Please cancel it instead.'),
    );
    renderControls('published');

    fireEvent.click(screen.getByRole('button', { name: 'Unpublish event' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm unpublish' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Please cancel it instead.');
    expect(mocks.refresh).not.toHaveBeenCalled();
  });

  it('asks before deleting, then goes to the events list', async () => {
    mocks.deletePartnerEvent.mockResolvedValueOnce(undefined);
    renderControls('draft');

    fireEvent.click(screen.getByRole('button', { name: 'Delete event' }));
    expect(mocks.deletePartnerEvent).not.toHaveBeenCalled();
    fireEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete event' }),
    );

    await waitFor(() => {
      expect(mocks.push).toHaveBeenCalledWith('/partner/host/events');
    });
    expect(mocks.deletePartnerEvent).toHaveBeenCalledWith('org_1', 'evt_1', expect.any(String));
  });

  it('publishes a draft with review then publish and reuses the key on retry', async () => {
    mocks.continueApprovedExternalEvent
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce({});
    renderControls('draft');

    fireEvent.click(screen.getByRole('button', { name: 'Publish event' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Network down');
    fireEvent.click(screen.getByRole('button', { name: 'Publish event' }));

    await waitFor(() => {
      expect(mocks.refresh).toHaveBeenCalled();
    });
    const [first, second] = mocks.continueApprovedExternalEvent.mock.calls;
    expect(second?.[2]).toBe(first?.[2]);
  });
});
