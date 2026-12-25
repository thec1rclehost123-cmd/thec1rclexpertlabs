import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ApiClientError } from '@c1rcle/api-client';

import { getPartnerPublicProfile } from '@/lib/partner/partner-profile-repository';

import { PartnerProfilePanel } from './PartnerProfilePanel';

import type { PartnerRelationship } from '@/data/partner-data-source';
import type { ComponentProps } from 'react';

vi.mock('@/lib/partner/partner-profile-repository', () => ({
  getPartnerPublicProfile: vi.fn(),
}));

// One router object, as in the app: a new one per render would re-run the focus effect.
const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: ComponentProps<'a'>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const venue: PartnerRelationship = {
  id: 'venue-m3-test',
  organizationId: 'venue-org-m3-test',
  venueId: 'venue-m3-test',
  name: 'Test Venue',
  initials: 'TV',
  kind: 'venue',
  role: 'Venue',
  location: 'Pune',
  genres: [],
  stats: [],
  upcomingEvents: [],
  verified: false,
  cardTone: 'teal',
  status: 'Partnered',
};

describe('PartnerProfilePanel', () => {
  it('labels the profile using the relationship kind', () => {
    render(<PartnerProfilePanel partner={venue} closeHref="/partner/host/partners" />);

    expect(screen.getByText('Venue · Pune')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
    expect(screen.queryByText('Promoter · Pune')).not.toBeInTheDocument();
  });

  it('asks before sending a connection request', () => {
    const { status: _status, ...stranger } = venue;
    const onConnect = vi.fn();
    render(
      <PartnerProfilePanel
        partner={stranger}
        closeHref="/partner/host/partners"
        onConnect={onConnect}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    expect(screen.getByRole('heading', { name: 'Send a request to Test Venue?' })).toHaveFocus();
    expect(onConnect).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onConnect).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    fireEvent.click(screen.getByRole('button', { name: 'Send request' }));
    expect(onConnect).toHaveBeenCalledExactlyOnceWith(stranger);
  });

  it('explains when a connected Promoter cannot be assigned to events', () => {
    render(
      <PartnerProfilePanel
        partner={{
          ...venue,
          id: 'promoter-1',
          name: 'AnilPromoter',
          kind: 'promoter',
          role: 'Promoter',
          eventAssignmentAvailability: 'unavailable',
        }}
        closeHref="/partner/host/partners"
      />,
    );

    expect(screen.getByText('Event assignment: Unavailable')).toBeInTheDocument();
  });

  it('shows "Profile not available" when the profile API returns 404', async () => {
    vi.mocked(getPartnerPublicProfile).mockRejectedValueOnce(
      new ApiClientError({
        code: 'not_found',
        message: 'Not found',
        status: 404,
        requestId: undefined,
        fieldErrors: undefined,
      }),
    );
    render(
      <PartnerProfilePanel
        partner={venue}
        organizationId="promoter-org-1"
        closeHref="/partner/promoter/partners"
      />,
    );

    expect(await screen.findByText('Profile not available')).toBeInTheDocument();
  });

  it('keeps the generic message for other profile failures', async () => {
    vi.mocked(getPartnerPublicProfile).mockRejectedValueOnce(new Error('network down'));
    render(
      <PartnerProfilePanel
        partner={venue}
        organizationId="promoter-org-1"
        closeHref="/partner/promoter/partners"
      />,
    );

    expect(
      await screen.findByText('Full profile details are unavailable right now.'),
    ).toBeInTheDocument();
  });
});
