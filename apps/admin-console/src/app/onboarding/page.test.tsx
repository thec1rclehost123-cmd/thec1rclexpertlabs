import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import OnboardingDesk from '@/app/onboarding/page';

import type * as AdminApi from '@/lib/admin/admin-api';
import type { OnboardingRequestDto } from '@c1rcle/contracts';

vi.mock('@/lib/admin/admin-api', async (importOriginal) => {
  const actual = await importOriginal<typeof AdminApi>();
  return { ...actual, listOnboardingApplications: vi.fn() };
});

const adminApi = await import('@/lib/admin/admin-api');

const doc = (label: string, status: 'pending' | 'verified' | 'rejected') => ({
  label,
  storagePath: `kyc/${label}.jpg`,
  uploadedAt: '2026-12-01T10:00:00.000Z',
  status,
  reviewedBy: null,
  reviewedAt: null,
  rejectionReason: null,
});

const application = (documents: OnboardingRequestDto['documents']): OnboardingRequestDto => ({
  id: 'app_1',
  userId: 'user_1',
  status: 'submitted',
  requestedType: 'venue',
  plan: 'basic',
  profile: {
    legalName: 'Keshvi Venue',
    contactPerson: 'Keshvi',
    phone: '9999999999',
    city: 'Mumbai',
  },
  documents,
  missingDocuments: [],
  submittedAt: '2026-12-01T10:00:00.000Z',
  reviewedBy: null,
  reviewedAt: null,
  reviewNote: null,
  provisionedOrganizationId: null,
  version: 1,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
});

function renderDesk(app: OnboardingRequestDto) {
  vi.mocked(adminApi.listOnboardingApplications).mockResolvedValue({
    items: [app],
    pageInfo: { page: 1, pageSize: 100, total: 1, hasNextPage: false },
  });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <OnboardingDesk />
    </QueryClientProvider>,
  );
}

describe('Onboarding desk — why Approve is disabled', () => {
  beforeEach(() => {
    vi.mocked(adminApi.listOnboardingApplications).mockReset();
  });

  it('lists each blocking document and links to the KYC desk', async () => {
    renderDesk(application([doc('id_front', 'verified'), doc('id_back', 'pending')]));

    const approve = await screen.findByRole('button', { name: 'Approve' });
    expect(approve).toBeDisabled();
    expect(approve).toHaveAccessibleDescription(/Approve is locked until KYC is complete/);

    expect(screen.getByText('ID (back) — waiting for KYC check')).toBeInTheDocument();
    expect(screen.getByText('Selfie — not uploaded')).toBeInTheDocument();
    expect(screen.queryByText(/ID \(front\)/)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Verify documents on KYC review/ })).toHaveAttribute(
      'href',
      '/kyc-review',
    );
  });

  it('shows no reason once every required document is verified', async () => {
    renderDesk(
      application([
        doc('id_front', 'verified'),
        doc('id_back', 'verified'),
        doc('selfie', 'verified'),
      ]),
    );

    expect(await screen.findByRole('button', { name: 'Approve' })).toBeEnabled();
    expect(screen.queryByText(/Approve is locked/)).not.toBeInTheDocument();
  });
});
