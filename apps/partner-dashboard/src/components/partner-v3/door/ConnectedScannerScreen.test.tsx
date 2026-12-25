import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiClientError } from '@c1rcle/api-client';
import { clearSession, markHydrated, setSession } from '@c1rcle/auth';

import { ApiClientError } from '@c1rcle/api-client';

import { ConnectedScannerScreen } from './ConnectedScannerScreen';

const mockBffPost = vi.fn<(...args: readonly unknown[]) => Promise<unknown>>();

vi.mock('@/lib/bff/bff-client', () => ({
  bffClient: { post: (options: unknown) => mockBffPost(options) },
}));

const startedShift = {
  sessionId: 'sess_1',
  sessionToken: 'scanner-secret',
  sessionExpiresAt: '2026-10-28T22:00:00.000Z',
  event: {
    id: 'evt_1',
    title: 'Night Out',
    slug: 'night-out',
    venueId: 'venue_1',
    startAt: '2026-10-28T20:00:00.000Z',
    endAt: null,
    status: 'published',
    capacity: 100,
  },
  permissions: { canScan: true, canDoorEntry: true, canWalkIn: false, canCharge: false },
  gate: 'Front',
  tiers: [],
  stats: {
    eventId: 'evt_1',
    occupancy: { inside: 0, capacity: 100, remaining: 100, prebooked: 0, doorEntries: 0 },
    byEntryType: {},
    scans: {
      total: 0,
      consumed: 0,
      denied: 0,
      pending: 0,
      revoked: 0,
      expired: 0,
      cancelled: 0,
      overridden: 0,
    },
    doorSales: { count: 0, grossPaise: 0 },
    coverWallet: {
      activeWallets: 0,
      totalBalancePaise: 0,
      totalCreditsPaise: 0,
      totalDebitsPaise: 0,
    },
    generatedAt: '2026-10-28T19:00:00.000Z',
  },
  device: { deviceId: 'device_1', deviceName: 'Door device' },
};

describe('ConnectedScannerScreen', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockBffPost.mockReset();
  });

  it('starts a shift with the right code after a wrong one was refused', async () => {
    mockBffPost
      .mockRejectedValueOnce(
        new ApiClientError({
          code: 'not_found',
          message: "We couldn't find this door code.",
          status: 404,
          requestId: undefined,
          fieldErrors: undefined,
        }),
      )
      .mockResolvedValueOnce(startShift);
    render(
      <ConnectedScannerScreen
        eventId="evt_1"
        organizationId="org_1"
        eventTitle="Night Out"
        eventEndAt={null}
      />,
    );
    const start = screen.getByRole('button', { name: 'Start scanner shift' });
    fireEvent.change(screen.getByLabelText('Event door code'), { target: { value: 'WRONG' } });
    fireEvent.click(start);
    await screen.findByRole('alert');
    fireEvent.change(screen.getByLabelText('Event door code'), { target: { value: 'RIGHT' } });
    fireEvent.click(start);
    await screen.findByText(/Scanner shift active/);

    // The server refuses a reused key once the details differ.
    const keys = mockBffPost.mock.calls.map(
      ([options]) => (options as { body: { idempotencyKey: string } }).body.idempotencyKey,
    );
    expect(keys).toHaveLength(2);
    expect(keys[0]).not.toBe(keys[1]);
  });

  it('requires the operator to verify each holder before restricted admission', async () => {
    mockBffPost
      .mockResolvedValueOnce(startedShift)
      .mockResolvedValueOnce({
        status: 'valid',
        denyReason: null,
        denyMessage: null,
        entitlement: {
          id: 'ent_1',
          tierId: 'tier_1',
          tierName: 'Student',
          holderName: 'Guest',
          scansUsed: 0,
          scansAllowed: 1,
          status: 'valid',
          eligibilityPolicy: { audienceType: 'STUDENT', minAge: null, maxAge: null },
        },
      })
      .mockRejectedValueOnce(new Error('Temporary scanner failure.'))
      .mockResolvedValueOnce({ status: 'consumed', checkInId: 'scan_1' });

    render(
      <ConnectedScannerScreen
        eventId="evt_1"
        organizationId="org_1"
        eventTitle="Night Out"
        eventEndAt={null}
      />,
    );

    fireEvent.change(screen.getByLabelText('Event door code'), { target: { value: 'DOORCODE' } });
    fireEvent.click(screen.getByRole('button', { name: 'Start scanner shift' }));
    await screen.findByText(/Scanner shift active/);
    fireEvent.change(screen.getByLabelText('Ticket QR payload'), {
      target: { value: 'ticket-token' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Check ticket' }));
    await screen.findByText(/Eligibility check: STUDENT/);

    const admit = screen.getByRole('button', { name: 'Admit ticket' });
    expect(admit).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(admit);
    await screen.findByRole('alert');
    fireEvent.click(admit);
    await screen.findByText('Admission recorded');

    await waitFor(() => {
      expect(mockBffPost).toHaveBeenCalledTimes(4);
    });
    const firstAttempt = mockBffPost.mock.calls[2]?.[0] as {
      body: Record<string, unknown>;
    };
    const retry = mockBffPost.mock.calls[3]?.[0] as {
      body: Record<string, unknown>;
    };
    expect(firstAttempt.body).toMatchObject({
      operation: 'scan',
      eligibilityVerified: true,
    });
    expect(retry.body['idempotencyKey']).toBe(firstAttempt.body['idempotencyKey']);
  });

  it('redeems an active ticket extra through the scanner session', async () => {
    mockBffPost
      .mockResolvedValueOnce(startedShift)
      .mockResolvedValueOnce({
        status: 'valid',
        denyReason: null,
        denyMessage: null,
        entitlement: {
          id: 'ent_1',
          tierId: 'tier_1',
          tierName: 'General',
          holderName: 'Guest',
          scansUsed: 0,
          scansAllowed: 1,
          status: 'valid',
          ticketAddons: [
            {
              id: 'addon_ent_1',
              addonId: 'addon_1',
              name: 'Parking',
              kind: 'parking',
              unitPricePaise: 500,
              status: 'active',
              createdAt: '2026-10-28T19:00:00.000Z',
              redeemedAt: null,
            },
          ],
        },
      })
      .mockResolvedValueOnce({
        entitlementId: 'ent_1',
        addon: {
          id: 'addon_ent_1',
          addonId: 'addon_1',
          name: 'Parking',
          kind: 'parking',
          unitPricePaise: 500,
          status: 'redeemed',
          createdAt: '2026-10-28T19:00:00.000Z',
          redeemedAt: '2026-10-28T19:30:00.000Z',
        },
      });

    render(
      <ConnectedScannerScreen
        eventId="evt_1"
        organizationId="org_1"
        eventTitle="Night Out"
        eventEndAt={null}
      />,
    );

    fireEvent.change(screen.getByLabelText('Event door code'), { target: { value: 'DOORCODE' } });
    fireEvent.click(screen.getByRole('button', { name: 'Start scanner shift' }));
    await screen.findByText(/Scanner shift active/);
    fireEvent.change(screen.getByLabelText('Ticket QR payload'), {
      target: { value: 'ticket-token' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Check ticket' }));
    await screen.findByText('Parking · active');
    fireEvent.click(screen.getByRole('button', { name: 'Redeem extra' }));
    await screen.findByText('Parking · redeemed');

    const redemption = mockBffPost.mock.calls[2]?.[0] as {
      body: Record<string, unknown>;
      path: string;
      retries: number;
    };
    expect(redemption).toMatchObject({
      path: '/api/bff/door',
      retries: 0,
      body: {
        operation: 'redeemAddon',
        eventId: 'evt_1',
        entitlementId: 'ent_1',
        addonEntitlementId: 'addon_ent_1',
      },
    });
    expect(redemption.body['idempotencyKey']).toBeTruthy();
  });

  it('lets an organizer create an event-scoped scanner code before starting a shift', async () => {
    mockBffPost.mockResolvedValueOnce({ items: [] }).mockResolvedValueOnce({
      id: 'code_1',
      code: 'C1R-ABCDEFGH',
      eventId: 'evt_1',
      organizationId: 'org_1',
      venueId: 'venue_1',
      type: 'scan_only',
      gate: null,
      status: 'active',
      maxDevices: 5,
      allowReuse: false,
      expiresAt: null,
      revokedAt: null,
      revokedReason: null,
      stats: {
        scansCount: 0,
        doorEntriesCount: 0,
        doorRevenue: 0,
        lastUsedAt: null,
        activeSessions: 0,
      },
      createdAt: '2026-11-12T00:00:00.000Z',
    });

    render(
      <ConnectedScannerScreen
        eventId="evt_1"
        organizationId="org_1"
        eventTitle="Night Out"
        eventEndAt={null}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Manage scanner codes' }));
    await screen.findByText('No active scanner codes for this event.');
    fireEvent.click(screen.getByRole('button', { name: 'Create scanner code' }));
    await screen.findByText('C1R-ABCDEFGH');

    const create = mockBffPost.mock.calls[1]?.[0] as { body: Record<string, unknown> };
    expect(create.body).toMatchObject({
      operation: 'codesCreate',
      organizationId: 'org_1',
      eventId: 'evt_1',
      type: 'scan_only',
      maxDevices: 5,
      allowReuse: false,
      expiresAt: null,
    });
    expect(create.body['idempotencyKey']).toBeTruthy();
  });
});

describe('ConnectedScannerScreen saved draft', () => {
  interface Draft {
    sessionId: string;
    shiftActive: boolean;
    gate: string | null;
    qrPayload: string;
    sessionExpiresAt: string;
    updatedAt: string;
  }
  /** Stands in for the database behind `/api/bff/door`. */
  let savedDraft: Draft | null;
  let answers: Record<string, () => Promise<unknown>>;
  const shiftEnded = new ApiClientError({
    code: 'unknown',
    message: 'Your door shift has ended. Enter the door code to start again.',
    status: 410,
    requestId: undefined,
    fieldErrors: undefined,
  });

  const bodies = (operation: string) =>
    mockBffPost.mock.calls
      .map((call) => (call[0] as { body: Record<string, unknown> }).body)
      .filter((body) => body['operation'] === operation);

  function openDoorMode() {
    return render(
      <ConnectedScannerScreen
        eventId="evt_1"
        organizationId="org_1"
        eventTitle="Night Out"
        eventEndAt={null}
      />,
    );
  }

  async function startShift(code = 'DOORCODE') {
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Start scanner shift' })).toBeEnabled();
    });
    fireEvent.change(screen.getByLabelText('Event door code'), { target: { value: code } });
    fireEvent.click(screen.getByRole('button', { name: 'Start scanner shift' }));
    await screen.findByText(/Scanner shift active/);
  }

  async function typeTicket(value = 'ticket-token') {
    fireEvent.change(screen.getByLabelText('Ticket QR payload'), { target: { value } });
    await waitFor(() => {
      expect(savedDraft?.qrPayload).toBe(value);
    });
  }

  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    savedDraft = null;
    answers = {};
    mockBffPost.mockReset();
    mockBffPost.mockImplementation((options) => {
      const { body } = options as { body: Record<string, unknown> };
      const operation = String(body['operation']);
      const answer = answers[operation];
      if (answer) return answer();
      if (operation === 'start') return Promise.resolve(startedShift);
      if (operation === 'resume') return Promise.resolve({ draft: savedDraft });
      if (operation === 'saveDraft') {
        savedDraft = {
          sessionId: String(body['sessionId']),
          shiftActive: true,
          gate: 'Front',
          qrPayload: String(body['qrPayload']),
          sessionExpiresAt: '2026-10-28T22:00:00.000Z',
          updatedAt: '2026-10-28T20:00:00.000Z',
        };
        return Promise.resolve({ draft: savedDraft });
      }
      if (operation === 'end') {
        savedDraft = null;
        return Promise.resolve({ ended: true });
      }
      return Promise.reject(new Error(`Unexpected ${operation}`));
    });
    act(() => {
      setSession(
        {
          user: {
            id: 'user_1',
            email: 'door@example.test',
            displayName: 'Door staff',
            role: 'partner',
            avatarUrl: null,
          } as Parameters<typeof setSession>[0]['user'],
        },
        null,
        0,
      );
      markHydrated();
    });
  });
  afterEach(() => {
    act(() => {
      clearSession();
    });
  });

  it('restores the shift and the typed ticket after a refresh', async () => {
    const page = openDoorMode();
    await startShift();
    await typeTicket();
    page.unmount();
    openDoorMode();

    expect(await screen.findByText(/Scanner shift active · Night Out · Front/)).toBeInTheDocument();
    expect(screen.getByLabelText('Ticket QR payload')).toHaveValue('ticket-token');
    expect(bodies('start')).toHaveLength(1);
  });

  it('saves the shift as soon as it starts, before any ticket is typed', async () => {
    openDoorMode();
    await startShift();
    await waitFor(() => {
      expect(savedDraft).toMatchObject({ sessionId: 'sess_1', qrPayload: '' });
    });
  });

  it('never sends the scanner token or the door code with the draft', async () => {
    openDoorMode();
    await startShift();
    await typeTicket();
    const sent = JSON.stringify(bodies('saveDraft'));
    const stored = JSON.stringify([
      Object.entries(window.sessionStorage),
      Object.entries(window.localStorage),
    ]);
    for (const secret of ['scanner-secret', 'DOORCODE']) {
      expect(sent).not.toContain(secret);
      expect(stored).not.toContain(secret);
    }
    expect(stored).not.toContain('ticket-token');
  });

  it('uses one device id, so a refresh does not use another place on the code', async () => {
    const page = openDoorMode();
    await startShift();
    page.unmount();
    savedDraft = null;
    openDoorMode();
    await startShift();

    const ids = [...bodies('start'), ...bodies('resume')].map((body) => body['deviceId']);
    expect(ids).toHaveLength(4);
    expect(ids[0]).toBeTruthy();
    expect(new Set(ids).size).toBe(1);
  });

  it('forgets a ticket once it has been admitted', async () => {
    answers['lookup'] = () =>
      Promise.resolve({ status: 'valid', denyReason: null, denyMessage: null, entitlement: null });
    answers['scan'] = () => Promise.resolve({ status: 'consumed', checkInId: 'scan_1' });
    const page = openDoorMode();
    await startShift();
    await typeTicket();
    fireEvent.click(screen.getByRole('button', { name: 'Check ticket' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Admit ticket' }));
    await screen.findByText('Admission recorded');
    await waitFor(() => {
      expect(savedDraft?.qrPayload).toBe('');
    });
    page.unmount();
    openDoorMode();

    expect(await screen.findByLabelText('Ticket QR payload')).toHaveValue('');
  });

  it('keeps the ticket when the saved shift has ended', async () => {
    const page = openDoorMode();
    await startShift();
    await typeTicket();
    page.unmount();
    savedDraft = { ...(savedDraft as unknown as Draft), shiftActive: false };
    openDoorMode();

    expect(await screen.findByRole('alert')).toHaveTextContent('Your door shift has ended.');
    await startShift('NEWCODE');
    expect(screen.getByLabelText('Ticket QR payload')).toHaveValue('ticket-token');
  });

  it('keeps the ticket when the shift ends during a check', async () => {
    answers['lookup'] = () => Promise.reject(shiftEnded);
    openDoorMode();
    await startShift();
    await typeTicket();
    fireEvent.click(screen.getByRole('button', { name: 'Check ticket' }));
    await screen.findByLabelText('Event door code');
    await startShift('NEWCODE');
    expect(screen.getByLabelText('Ticket QR payload')).toHaveValue('ticket-token');
  });

  it('says so when the draft cannot be loaded or saved', async () => {
    answers['resume'] = () => Promise.reject(new Error('offline'));
    answers['saveDraft'] = () => Promise.reject(new Error('offline'));
    openDoorMode();
    expect(await screen.findByRole('alert')).toHaveTextContent('could not be loaded');
    await startShift();
    expect(await screen.findByText(/This ticket is not saved yet/)).toBeInTheDocument();
  });

  it('never lets an older save replace a newer one', async () => {
    openDoorMode();
    await startShift();
    await waitFor(() => {
      expect(bodies('saveDraft')).toHaveLength(1);
    });
    let finishFirst: (() => void) | undefined;
    answers['saveDraft'] = () =>
      new Promise((resolve) => {
        finishFirst = () => {
          resolve({ draft: savedDraft });
        };
      });
    const field = screen.getByLabelText('Ticket QR payload');
    fireEvent.change(field, { target: { value: 'first' } });
    await waitFor(() => {
      expect(bodies('saveDraft')).toHaveLength(2);
    });
    fireEvent.change(field, { target: { value: '' } });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(bodies('saveDraft')).toHaveLength(2);
    delete answers['saveDraft'];
    finishFirst?.();
    await waitFor(() => {
      expect(bodies('saveDraft').at(-1)).toMatchObject({ qrPayload: '' });
    });
    expect(bodies('saveDraft')).toHaveLength(3);
  });

  it('ends the shift and deletes the draft', async () => {
    openDoorMode();
    await startShift();
    await typeTicket();
    fireEvent.click(screen.getByRole('button', { name: 'End shift' }));

    expect(await screen.findByLabelText('Event door code')).toHaveValue('');
    expect(savedDraft).toBeNull();
    expect(bodies('end')[0]).toMatchObject({ eventId: 'evt_1', sessionId: 'sess_1' });
  });
});
