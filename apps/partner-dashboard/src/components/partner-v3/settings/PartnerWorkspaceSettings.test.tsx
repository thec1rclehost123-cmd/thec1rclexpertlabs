import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiClientError } from '@c1rcle/api-client';

import { PartnerWorkspaceSettings } from './PartnerWorkspaceSettings';

import type { PartnerSettingsDto, UpdatePartnerSettingsInput } from '@c1rcle/contracts/client';

const mocks = vi.hoisted(() => ({
  auth: {
    profile: {
      email: 'owner@example.test',
      displayName: 'Owner',
      activeMembership: { partnerId: 'org_1', role: 'owner' },
    },
    signOut: vi.fn(),
  },
  getSettings: vi.fn<() => Promise<PartnerSettingsDto>>(),
  updateSettings:
    vi.fn<(id: string, update: UpdatePartnerSettingsInput) => Promise<PartnerSettingsDto>>(),
  upload: vi.fn(),
  getVenue: vi.fn(),
  getVenueProfile: vi.fn(),
  updateVenueProfile: vi.fn(),
  getMenu: vi.fn(),
  updateMenu: vi.fn(),
}));

vi.mock('@/components/providers/DashboardAuthProvider', () => ({
  useDashboardAuth: () => mocks.auth,
}));
vi.mock('@/components/promoter/PromoterAgreementPanel', () => ({
  PromoterAgreementPanel: () => <div>Agreement panel</div>,
}));
vi.mock('@/lib/settings/partner-settings-repository', () => ({
  getPartnerSettings: mocks.getSettings,
  updatePartnerSettings: mocks.updateSettings,
  uploadPartnerProfileImage: mocks.upload,
}));
vi.mock('@/lib/venue/venue-repository', () => ({
  getMyVenue: mocks.getVenue,
  getVenueProfile: mocks.getVenueProfile,
  updateVenueProfile: mocks.updateVenueProfile,
  getVenueMenu: mocks.getMenu,
  updateVenueMenu: mocks.updateMenu,
}));
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: React.ComponentProps<'a'>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const settings: PartnerSettingsDto = {
  organizationId: 'org_1',
  displayName: 'Workspace',
  handle: 'workspace',
  profile: {
    bio: '',
    photoUrl: null,
    coverUrl: null,
    city: '',
    genres: [],
    instagram: '',
    website: '',
  },
  privacy: { profileVisible: true, showGuestList: false },
  inAppNotifications: {
    eventUpdates: true,
    orderUpdates: true,
    requests: true,
    partnerships: true,
    payouts: true,
  },
  memberSince: '2025-01-01T00:00:00.000Z',
  stats: { events: 0, ticketsSold: 0, checkIns: 0, connections: 0 },
};

const venueId = 'ven_01JFXK8V2Q7M4N9P3R5T6W8Y0Z';

function mockVenueWithProfile() {
  mocks.getVenue.mockResolvedValue({
    id: venueId,
    organizationId: 'org_1',
    name: 'Venue One',
    slug: 'venue-one',
    status: 'active',
    description: '',
    capacity: 300,
    city: 'Mumbai',
    version: 1,
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
  });
  mocks.getVenueProfile.mockResolvedValue({
    public: {
      name: 'Venue One',
      slug: 'venue-one',
      description: '',
      photoUrl: null,
      address: { city: 'Mumbai' },
      facilities: [],
      capacity: 300,
      settings: { showGuestList: false, activityEnabled: true },
    },
    private: {
      contactEmail: null,
      contactPhone: null,
      socials: {},
      internalNotes: '',
    },
  });
  mocks.getMenu.mockResolvedValue({ sections: [], updatedAt: null });
}

describe('PartnerWorkspaceSettings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.auth.profile.activeMembership.role = 'owner';
    mocks.getSettings.mockResolvedValue(settings);
    mocks.updateSettings.mockImplementation((_id, update) =>
      Promise.resolve({
        ...settings,
        displayName: update.displayName ?? settings.displayName,
        handle: update.handle ?? settings.handle,
        profile: { ...settings.profile, ...update.profile },
        inAppNotifications: {
          eventUpdates:
            update.inAppNotifications?.eventUpdates ?? settings.inAppNotifications.eventUpdates,
          orderUpdates:
            update.inAppNotifications?.orderUpdates ?? settings.inAppNotifications.orderUpdates,
          requests: update.inAppNotifications?.requests ?? settings.inAppNotifications.requests,
          partnerships:
            update.inAppNotifications?.partnerships ?? settings.inAppNotifications.partnerships,
          payouts: update.inAppNotifications?.payouts ?? settings.inAppNotifications.payouts,
        },
        privacy: {
          profileVisible: update.privacy?.profileVisible ?? settings.privacy.profileVisible,
          showGuestList: update.privacy?.showGuestList ?? settings.privacy.showGuestList,
        },
      }),
    );
    mocks.getVenue.mockResolvedValue(null);
  });

  it('shows role-specific settings sections and persists an in-app preference', async () => {
    const user = userEvent.setup();
    render(<PartnerWorkspaceSettings studio="venue" />);
    await screen.findByRole('heading', { name: 'Settings' });
    expect(screen.getByRole('button', { name: 'Menu & door' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Agreement & handle' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Notifications' }));
    await user.click(screen.getByRole('checkbox', { name: /Event updates/ }));
    await waitFor(() => {
      expect(mocks.updateSettings).toHaveBeenCalledWith('org_1', {
        inAppNotifications: { eventUpdates: false },
      });
    });
  });

  it('shows a save failure and leaves the persisted checkbox state intact', async () => {
    const user = userEvent.setup();
    mocks.updateSettings.mockRejectedValue(new Error('Permission denied'));
    render(<PartnerWorkspaceSettings studio="host" />);
    await screen.findByRole('heading', { name: 'Settings' });
    await user.click(screen.getByRole('button', { name: 'Notifications' }));
    const checkbox = screen.getByRole('checkbox', { name: /Event updates/ });
    await user.click(checkbox);
    expect(await screen.findByRole('alert')).toHaveTextContent('Permission denied');
    expect(checkbox).toBeChecked();
  });

  it('identifies the failed settings request and displays safe validation details', async () => {
    mocks.getSettings.mockRejectedValue(
      new ApiClientError({
        code: 'validation',
        message: 'Validation failed',
        status: 422,
        requestId: undefined,
        fieldErrors: { organizationId: ['Invalid opaque id format'] },
      }),
    );

    render(<PartnerWorkspaceSettings studio="venue" />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Partner settings: Validation failed (organizationId: Invalid opaque id format)',
    );
    expect(mocks.getVenue).not.toHaveBeenCalled();
  });

  it('keeps Promoter agreement and handle settings separate from other roles', async () => {
    render(<PartnerWorkspaceSettings studio="promoter" />);
    await screen.findByRole('heading', { name: 'Settings' });
    await userEvent.setup().click(screen.getByRole('button', { name: 'Agreement & handle' }));
    expect(screen.getByText('Agreement panel')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Public handle' })).toHaveValue('workspace');
  });

  it('routes the Host team settings shortcut to the Host staff list', async () => {
    const user = userEvent.setup();
    render(<PartnerWorkspaceSettings studio="host" />);
    await screen.findByRole('heading', { name: 'Settings' });
    await user.click(screen.getByRole('button', { name: 'Team' }));
    expect(screen.getByRole('link', { name: 'Manage team' })).toHaveAttribute(
      'href',
      '/partner/host/partners?tab=staff',
    );
  });

  it('disables profile writes for a read-only organization member', async () => {
    mocks.auth.profile.activeMembership.role = 'member';
    render(<PartnerWorkspaceSettings studio="host" />);
    await screen.findByRole('heading', { name: 'Settings' });
    expect(screen.getByRole('textbox', { name: 'Display name' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Save profile' })).toBeDisabled();
  });
  it('keeps Save profile disabled until the profile changes', async () => {
    const user = userEvent.setup();
    render(<PartnerWorkspaceSettings studio="host" />);
    await screen.findByRole('heading', { name: 'Settings' });
    const save = screen.getByRole('button', { name: 'Save profile' });
    expect(save).toBeDisabled();
    await user.type(screen.getByRole('textbox', { name: 'City or area' }), '   ');
    expect(save).toBeDisabled();
    expect(mocks.updateSettings).not.toHaveBeenCalled();
    expect(screen.queryByText('Profile saved.')).not.toBeInTheDocument();
  });

  it('blocks saving invalid profile fields and shows field errors', async () => {
    const user = userEvent.setup();
    render(<PartnerWorkspaceSettings studio="host" />);
    await screen.findByRole('heading', { name: 'Settings' });
    await user.clear(screen.getByRole('textbox', { name: 'Display name' }));
    await user.type(screen.getByRole('textbox', { name: 'Instagram' }), 'not a handle!');
    await user.type(screen.getByRole('textbox', { name: 'Website' }), 'example');
    await user.click(screen.getByRole('button', { name: 'Save profile' }));
    expect(screen.getByText('Display name is required.')).toBeInTheDocument();
    expect(screen.getByText(/Enter an Instagram handle/)).toBeInTheDocument();
    expect(screen.getByText(/Enter a full website address/)).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /^Display name/ })).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(mocks.updateSettings).not.toHaveBeenCalled();
    expect(screen.queryByText('Profile saved.')).not.toBeInTheDocument();
  });

  it('saves a valid change once and disables Save again', async () => {
    const user = userEvent.setup();
    render(<PartnerWorkspaceSettings studio="host" />);
    await screen.findByRole('heading', { name: 'Settings' });
    await user.type(screen.getByRole('textbox', { name: 'City or area' }), ' Mumbai ');
    await user.click(screen.getByRole('button', { name: 'Save profile' }));
    await screen.findByText('Profile saved.');
    expect(mocks.updateSettings.mock.calls[0]?.[1].profile?.city).toBe('Mumbai');
    expect(screen.getByRole('button', { name: 'Save profile' })).toBeDisabled();
  });

  it('shows the full Venue ID in the venue panel, even for a read-only member', async () => {
    mocks.auth.profile.activeMembership.role = 'member';
    mockVenueWithProfile();
    render(<PartnerWorkspaceSettings studio="venue" />);
    await screen.findByRole('heading', { name: 'Settings' });
    expect(screen.getByText('Venue ID')).toBeInTheDocument();
    expect(screen.getByText(venueId).tagName).toBe('CODE');
    expect(screen.getByRole('button', { name: 'Copy Venue ID' })).toBeEnabled();
  });

  it('copies the exact Venue ID and confirms it', async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');
    mockVenueWithProfile();
    render(<PartnerWorkspaceSettings studio="venue" />);
    await user.click(await screen.findByRole('button', { name: 'Copy Venue ID' }));
    expect(writeText).toHaveBeenCalledWith(venueId);
    expect(await screen.findByText('Venue ID copied.')).toBeInTheDocument();
  });

  it('asks for a manual copy when the clipboard is unavailable', async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(new Error('denied'));
    mockVenueWithProfile();
    render(<PartnerWorkspaceSettings studio="venue" />);
    await user.click(await screen.findByRole('button', { name: 'Copy Venue ID' }));
    expect(
      await screen.findByText('Copy is unavailable. Select and copy the ID manually.'),
    ).toBeInTheDocument();
  });

  it('shows and copies the Organization ID for the Scanner login, even for a read-only member', async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');
    mocks.auth.profile.activeMembership.role = 'member';
    mockVenueWithProfile();
    render(<PartnerWorkspaceSettings studio="venue" />);
    await user.click(await screen.findByRole('button', { name: 'Copy Organization ID' }));
    expect(screen.getByText('org_1').tagName).toBe('CODE');
    expect(writeText).toHaveBeenCalledWith('org_1');
    expect(await screen.findByText('Organization ID copied.')).toBeInTheDocument();
  });

  it('shows the Organization ID even when the workspace has no venue yet', async () => {
    render(<PartnerWorkspaceSettings studio="venue" />);
    await screen.findByRole('heading', { name: 'Settings' });
    expect(screen.getByText('Organization ID')).toBeInTheDocument();
  });

  it.each(['host', 'promoter'] as const)(
    'hides the Organization ID in the %s panel, which has no door',
    async (studio) => {
      render(<PartnerWorkspaceSettings studio={studio} />);
      await screen.findByRole('heading', { name: 'Settings' });
      expect(screen.queryByText('Organization ID')).not.toBeInTheDocument();
    },
  );

  it('hides the Venue ID card when there is no venue', async () => {
    render(<PartnerWorkspaceSettings studio="venue" />);
    await screen.findByRole('heading', { name: 'Settings' });
    expect(screen.queryByText('Venue ID')).not.toBeInTheDocument();
  });

  it('hides the Venue ID card in the host panel', async () => {
    mockVenueWithProfile();
    render(<PartnerWorkspaceSettings studio="host" />);
    await screen.findByRole('heading', { name: 'Settings' });
    expect(screen.queryByText('Venue ID')).not.toBeInTheDocument();
    expect(mocks.getVenue).not.toHaveBeenCalled();
  });
});
