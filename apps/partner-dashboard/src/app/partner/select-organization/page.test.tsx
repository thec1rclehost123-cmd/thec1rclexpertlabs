import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import SelectOrganizationPage from './page';

import type { OrganizationDto } from '@c1rcle/contracts';

const mocks = vi.hoisted(() => ({ getOrganizations: vi.fn() }));

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock('@c1rcle/auth', () => ({ useSessionStore: () => ({ hydrated: true }) }));
vi.mock('@/lib/org/org-repository', () => ({ getOrganizations: mocks.getOrganizations }));
vi.mock('@/lib/org/active-org', () => ({
  getActiveOrgId: () => 'org-1',
  setActiveOrg: vi.fn(),
}));
vi.mock('@/lib/org/route-after-auth', () => ({
  redirectToFirstPendingInvite: vi.fn(),
  resolveLandingPath: vi.fn(),
}));

const organization = (extra: Partial<OrganizationDto>): OrganizationDto => ({
  id: 'org-1',
  name: 'Anil',
  slug: 'anil',
  role: 'owner',
  partnerType: 'venue',
  status: 'active',
  version: 1,
  createdAt: '2026-12-01T06:30:00.000Z',
  updatedAt: '2026-12-01T06:30:00.000Z',
  ...extra,
});

describe('SelectOrganizationPage', () => {
  beforeEach(() => {
    mocks.getOrganizations.mockReset();
  });

  it('tells two workspaces with the same name apart by what they are for', async () => {
    mocks.getOrganizations.mockResolvedValue([
      organization({}),
      organization({ id: 'org-2', partnerType: 'promoter' }),
    ]);
    render(<SelectOrganizationPage />);
    expect(await screen.findByText('Venue · Owner')).toBeInTheDocument();
    expect(screen.getByText('Promoter · Owner')).toBeInTheDocument();
  });

  it('adds the creation date when name, type and role are all the same', async () => {
    mocks.getOrganizations.mockResolvedValue([
      organization({}),
      organization({ id: 'org-2', createdAt: '2026-12-09T06:30:00.000Z' }),
    ]);
    render(<SelectOrganizationPage />);
    expect(await screen.findByText('Venue · Owner · Created 1 Dec 2026')).toBeInTheDocument();
    expect(screen.getByText('Venue · Owner · Created 9 Dec 2026')).toBeInTheDocument();
  });
});
