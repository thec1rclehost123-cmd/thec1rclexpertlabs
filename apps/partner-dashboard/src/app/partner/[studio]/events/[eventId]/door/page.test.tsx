import { describe, expect, it, vi } from 'vitest';

import StudioEventDoorPage from './page';

import type { ReactElement } from 'react';

const { notFound, loadPartnerEvent, loadVenueEventDetail } = vi.hoisted(() => ({
  notFound: vi.fn(() => {
    throw new Error('not found');
  }),
  loadPartnerEvent: vi.fn(),
  loadVenueEventDetail: vi.fn(),
}));

vi.mock('next/navigation', () => ({ notFound }));
vi.mock('@/lib/events/load-partner-event', () => ({ loadPartnerEvent }));
vi.mock('@/lib/events/load-venue-event-detail', () => ({ loadVenueEventDetail }));
vi.mock('@/components/partner-v3/door/ConnectedScannerScreen', () => ({
  ConnectedScannerScreen: () => null,
}));
vi.mock('@/components/venue/event-detail/VenueEventReadOnlySection', () => ({
  VenueEventReadOnlySection: () => null,
}));

const event = {
  id: 'evt_1',
  organizationId: 'org_1',
  title: 'Night Out',
  endAt: null,
};

function render(studio: string) {
  return StudioEventDoorPage({
    params: Promise.resolve({ studio, eventId: 'evt_1' }),
  }) as Promise<ReactElement<Record<string, unknown>>>;
}

describe('Event Door Mode route', () => {
  it('shows the scanner to the Host for its own event', async () => {
    loadPartnerEvent.mockResolvedValue(event);
    const element = await render('host');

    expect(element.props).toEqual({
      eventId: 'evt_1',
      organizationId: 'org_1',
      eventTitle: 'Night Out',
      eventEndAt: null,
    });
    expect(loadVenueEventDetail).not.toHaveBeenCalled();
  });

  it('shows the scanner to the Venue for a Venue-owned event', async () => {
    loadVenueEventDetail.mockResolvedValue({ event: { ownerType: 'venue' } });
    loadPartnerEvent.mockResolvedValue(event);
    const element = await render('venue');

    expect(element.props).toMatchObject({ eventId: 'evt_1', organizationId: 'org_1' });
  });

  it('tells the Venue that the Host manages the door of a Host-owned event', async () => {
    loadPartnerEvent.mockClear();
    loadVenueEventDetail.mockResolvedValue({ event: { ownerType: 'host' } });
    const element = await render('venue');

    expect(element.props).toMatchObject({ title: 'The Host manages this door' });
    expect(loadPartnerEvent).not.toHaveBeenCalled();
  });

  it('returns not found when the Venue cannot read the event', async () => {
    loadVenueEventDetail.mockRejectedValue(new Error('404'));
    await expect(render('venue')).rejects.toThrow('not found');
  });

  it('returns not found for unknown studios', async () => {
    await expect(render('promoter')).rejects.toThrow('not found');
  });
});
