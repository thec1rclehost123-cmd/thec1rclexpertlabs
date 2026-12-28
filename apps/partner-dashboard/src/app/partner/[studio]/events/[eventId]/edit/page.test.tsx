import { describe, expect, it, vi } from 'vitest';

import { ConnectedEventEditScreen } from '@/components/partner-v3/event-detail/ConnectedEventEditScreen';
import { VenueEventReadOnlySection } from '@/components/venue/event-detail/VenueEventReadOnlySection';

import StudioEventEditPage from './page';

const mocks = vi.hoisted(() => ({
  event: {
    id: 'local-event',
    organizationId: 'local-org',
    editable: undefined as boolean | undefined,
  },
}));
vi.mock('next/headers', () => ({
  cookies: () => Promise.resolve({ toString: () => 'c1rcle.active-org=local-org' }),
}));
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('not-found');
  },
}));
vi.mock('@/lib/org/active-org-cookie', () => ({
  getActiveOrgIdFromCookieHeader: () => 'local-org',
}));
vi.mock('@/lib/events/load-partner-event', () => ({
  loadPartnerEvent: vi.fn(() => Promise.resolve(mocks.event)),
}));
vi.mock('@/lib/events/load-partner-event-tiers', () => ({
  loadPartnerEventTiers: vi.fn(() => Promise.resolve([])),
}));
vi.mock('@/lib/events/load-venue-event-detail', () => ({
  loadVenueEventDetail: vi.fn(() => Promise.resolve({ event: { ownerType: 'venue' } })),
}));
vi.mock('@/components/partner-v3/event-detail/ConnectedEventEditScreen', () => ({
  ConnectedEventEditScreen: () => null,
}));
vi.mock('@/components/venue/event-detail/VenueEventReadOnlySection', () => ({
  VenueEventReadOnlySection: () => null,
}));

const render = (studio: string) =>
  StudioEventEditPage({ params: Promise.resolve({ studio, eventId: 'local-event' }) });

describe('event edit page editability', () => {
  it.each(['host', 'venue'])(
    'blocks %s edits when the gateway says editable: false',
    async (studio) => {
      mocks.event.editable = false;
      const page = await render(studio);
      expect(page.type).toBe(VenueEventReadOnlySection);
      expect(page.props).toMatchObject({ title: "This event can't be edited" });
    },
  );

  it.each([true, undefined])('keeps the editor when editable is %s', async (editable) => {
    mocks.event.editable = editable;
    const page = await render('host');
    expect(page.type).toBe(ConnectedEventEditScreen);
  });
});
