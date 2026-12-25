import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import StudioEventDoorPage from './page';

const { loadPartnerEvent, loadVenueEventDetail } = vi.hoisted(() => ({
  loadPartnerEvent: vi.fn(),
  loadVenueEventDetail: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('not found');
  },
}));
vi.mock('@/lib/events/load-partner-event', () => ({ loadPartnerEvent }));
vi.mock('@/lib/events/load-venue-event-detail', () => ({ loadVenueEventDetail }));

const open = async (studio: string) =>
  render(await StudioEventDoorPage({ params: Promise.resolve({ studio, eventId: 'evt_1' }) }));

describe('event Door Mode route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    loadPartnerEvent.mockResolvedValue({
      id: 'evt_1',
      organizationId: 'org_1',
      title: 'Dance +',
      endAt: null,
    });
  });

  it('opens the scanner with code management for an event the Venue owns', async () => {
    loadVenueEventDetail.mockResolvedValue({ event: { ownerType: 'venue' } });
    await open('venue');

    expect(screen.getByRole('heading', { name: 'Door Mode · Dance +' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Manage scanner codes' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start scanner shift' })).toBeInTheDocument();
  });

  it('keeps a Host event closed to the Venue', async () => {
    loadVenueEventDetail.mockResolvedValue({ event: { ownerType: 'host' } });
    await open('venue');

    expect(screen.getByText('The Host manages this door')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Start scanner shift' })).not.toBeInTheDocument();
    expect(loadPartnerEvent).not.toHaveBeenCalled();
  });

  it('returns not found when the Venue cannot read the event', async () => {
    loadVenueEventDetail.mockRejectedValue(new Error('not found upstream'));
    await expect(open('venue')).rejects.toThrow('not found');
    expect(loadPartnerEvent).not.toHaveBeenCalled();
  });

  it('still opens the scanner for the Host', async () => {
    await open('host');

    expect(screen.getByRole('button', { name: 'Start scanner shift' })).toBeInTheDocument();
    expect(loadVenueEventDetail).not.toHaveBeenCalled();
  });

  it('is not available in Promoter Studio', async () => {
    await expect(open('promoter')).rejects.toThrow('not found');
  });
});
