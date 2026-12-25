import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { csrfCookieName, forwardToGateway } from '@/lib/bff/auth-proxy';

import { POST } from './route';

vi.mock('@/lib/bff/auth-proxy', async (importOriginal) => {
  // eslint-disable-next-line @typescript-eslint/consistent-type-imports -- vitest mock factory
  const actual = await importOriginal<typeof import('@/lib/bff/auth-proxy')>();
  return { ...actual, forwardToGateway: vi.fn() };
});

const mockForward = vi.mocked(forwardToGateway);
const origin = 'http://localhost:3001';

function request(body: unknown, extraCookie = '') {
  return new NextRequest(`${origin}/api/bff/door`, {
    method: 'POST',
    headers: {
      origin,
      cookie: `better-auth.session_token=sess_abc; ${csrfCookieName()}=csrf-token${extraCookie}`,
      'x-csrf-token': 'csrf-token',
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
  });
}

beforeEach(() => mockForward.mockReset());
afterEach(() => vi.restoreAllMocks());

describe('/api/bff/door', () => {
  it('lists event scanner codes only through the manager-scoped gateway route', async () => {
    mockForward.mockResolvedValue(
      new Response(JSON.stringify({ items: [] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const response = await POST(
      request({ operation: 'codesList', organizationId: 'org_1', eventId: 'evt_1' }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(mockForward.mock.calls[0]?.[0]).toBe('/api/v2/events/evt_1/door-codes');
    expect(mockForward.mock.calls[0]?.[1]).toMatchObject({
      method: 'GET',
      headers: { 'x-organization-id': 'org_1' },
    });
  });

  it('revokes a scanner code through the code-scoped gateway route', async () => {
    mockForward.mockResolvedValue(new Response('{}', { status: 200 }));

    await POST(
      request({
        operation: 'codeRevoke',
        organizationId: 'org_1',
        codeId: 'code_1',
        reason: 'Lost device',
      }),
    );

    expect(mockForward.mock.calls[0]?.[0]).toBe('/api/v2/door-codes/code_1/revoke');
    expect(mockForward.mock.calls[0]?.[1]).toMatchObject({
      method: 'POST',
      body: { reason: 'Lost device' },
      headers: { 'x-organization-id': 'org_1' },
    });
  });

  it('creates scoped scanner codes with an idempotency key and validates the credential response', async () => {
    mockForward.mockResolvedValue(
      new Response(
        JSON.stringify({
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
        }),
        { status: 201, headers: { 'content-type': 'application/json' } },
      ),
    );

    const response = await POST(
      request({
        operation: 'codesCreate',
        organizationId: 'org_1',
        eventId: 'evt_1',
        idempotencyKey: 'door-code-create-1',
        type: 'scan_only',
        gate: null,
        maxDevices: 5,
        allowReuse: false,
        expiresAt: null,
      }),
    );

    expect(response.status).toBe(201);
    expect(mockForward.mock.calls[0]?.[0]).toBe('/api/v2/events/evt_1/door-codes');
    expect(mockForward.mock.calls[0]?.[1]).toMatchObject({
      method: 'POST',
      headers: {
        'x-organization-id': 'org_1',
        'idempotency-key': 'door-code-create-1',
      },
      body: { type: 'scan_only', gate: null, maxDevices: 5, allowReuse: false },
    });
    expect(mockForward.mock.calls[0]?.[1].body).not.toHaveProperty('organizationId');
    expect(mockForward.mock.calls[0]?.[1].body).not.toHaveProperty('eventId');
  });

  it('revokes a scanner code through the gateway door-code route', async () => {
    mockForward.mockResolvedValue(new Response('{}', { status: 404 }));

    await POST(
      request({
        operation: 'codeRevoke',
        organizationId: 'org_1',
        codeId: 'code_1',
        reason: 'Lost device',
      }),
    );

    expect(mockForward.mock.calls[0]?.[0]).toBe('/api/v2/door-codes/code_1/revoke');
    expect(mockForward.mock.calls[0]?.[1]).toMatchObject({
      method: 'POST',
      headers: { 'x-organization-id': 'org_1' },
      body: { reason: 'Lost device' },
    });
  });

  it('keeps organization and scanner credentials in authorized headers when opening a shift', async () => {
    mockForward.mockResolvedValue(
      new Response(
        JSON.stringify({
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
        }),
        { status: 201, headers: { 'content-type': 'application/json' } },
      ),
    );

    const response = await POST(
      request({
        operation: 'start',
        organizationId: 'org_1',
        idempotencyKey: 'door-start-123',
        eventId: 'evt_1',
        code: 'venue-code',
        deviceId: 'device_1',
        deviceName: 'Door device',
        sessionType: 'staff',
      }),
    );

    expect(response.status).toBe(201);
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(mockForward.mock.calls[0]?.[0]).toBe('/api/v2/door/sessions');
    expect(mockForward.mock.calls[0]?.[1]).toMatchObject({
      method: 'POST',
      headers: {
        'x-organization-id': 'org_1',
        'idempotency-key': 'door-start-123',
      },
      body: {
        eventId: 'evt_1',
        code: 'venue-code',
        deviceId: 'device_1',
        sessionType: 'staff',
      },
    });
    expect(mockForward.mock.calls[0]?.[1].body).not.toHaveProperty('organizationId');
    expect(mockForward.mock.calls[0]?.[1].body).not.toHaveProperty('idempotencyKey');
    const cookie = response.headers.get('set-cookie') ?? '';
    expect(cookie).toContain('c1rcle.door-shift.sess_1=scanner-secret');
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=strict/i);
    expect(cookie).toContain('Path=/api/bff/door');
  });

  it('rejects cross-origin and CSRF-invalid commands before gateway access', async () => {
    const crossOrigin = new NextRequest(`${origin}/api/bff/door`, {
      method: 'POST',
      headers: { origin: 'https://example.invalid', 'content-type': 'application/json' },
      body: '{}',
    });
    const denied = await POST(crossOrigin);
    expect(denied.status).toBe(403);
    expect(mockForward).not.toHaveBeenCalled();
  });

  it('binds restricted admission to the scanner-session header and stable idempotency key', async () => {
    mockForward.mockResolvedValue(
      new Response(JSON.stringify({ status: 'consumed', checkInId: 'scan_1' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const response = await POST(
      request({
        operation: 'scan',
        organizationId: 'org_1',
        idempotencyKey: 'scan-attempt-123',
        sessionToken: 'scanner-secret',
        eventId: 'evt_1',
        qrPayload: 'ticket-qr',
        eligibilityVerified: true,
      }),
    );

    expect(response.status).toBe(200);
    expect(mockForward.mock.calls[0]?.[0]).toBe('/api/v2/door/check-ins');
    expect(mockForward.mock.calls[0]?.[1]).toMatchObject({
      headers: {
        'x-organization-id': 'org_1',
        'x-scanner-session-token': 'scanner-secret',
        'idempotency-key': 'scan-attempt-123',
      },
      body: { eventId: 'evt_1', qrPayload: 'ticket-qr', eligibilityVerified: true },
    });
    expect(mockForward.mock.calls[0]?.[1].body).not.toHaveProperty('sessionToken');
    expect(mockForward.mock.calls[0]?.[1].body).not.toHaveProperty('organizationId');
  });

  it('forwards ticket-extra redemption with scanner credentials and validates its response', async () => {
    mockForward.mockResolvedValue(
      new Response(
        JSON.stringify({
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
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );

    const response = await POST(
      request({
        operation: 'redeemAddon',
        organizationId: 'org_1',
        idempotencyKey: 'addon-redeem-123',
        sessionToken: 'scanner-secret',
        eventId: 'evt_1',
        entitlementId: 'ent_1',
        addonEntitlementId: 'addon_ent_1',
      }),
    );

    expect(response.status).toBe(200);
    expect(mockForward.mock.calls[0]?.[0]).toBe('/api/v2/door/ticket-addons/redeem');
    expect(mockForward.mock.calls[0]?.[1]).toMatchObject({
      headers: {
        'x-organization-id': 'org_1',
        'x-scanner-session-token': 'scanner-secret',
        'idempotency-key': 'addon-redeem-123',
      },
      body: { eventId: 'evt_1', entitlementId: 'ent_1', addonEntitlementId: 'addon_ent_1' },
    });
    expect(mockForward.mock.calls[0]?.[1].body).not.toHaveProperty('sessionToken');
  });
});

describe('/api/bff/door shift recovery', () => {
  const shiftCookie = '; c1rcle.door-shift.SESS-1=scn_secret';
  const lookup = {
    operation: 'lookup',
    organizationId: 'org_1',
    sessionId: 'SESS-1',
    eventId: 'evt_1',
    qrPayload: 'ticket-qr',
  };
  const resume = {
    operation: 'resume',
    organizationId: 'org_1',
    eventId: 'evt_1',
    deviceId: 'device_1',
  };
  const end = { ...resume, operation: 'end', sessionId: 'SESS-1' };
  const draft = {
    sessionId: 'SESS-1',
    shiftActive: true,
    gate: 'Front',
    qrPayload: 'ticket-qr',
    sessionExpiresAt: '2026-10-28T22:00:00.000Z',
    updatedAt: '2026-10-28T20:00:00.000Z',
  };
  const draftReply = (value: unknown) =>
    new Response(JSON.stringify({ draft: value }), { status: 200 });
  const session = (status: string) =>
    new Response(
      JSON.stringify({
        id: 'SESS-1',
        eventId: 'evt_1',
        codeId: 'code_1',
        sessionToken: null,
        sessionExpiresAt: '2026-10-28T22:00:00.000Z',
        deviceId: 'device_1',
        deviceName: 'Door device',
        permissions: { canScan: true, canDoorEntry: true, canWalkIn: false, canCharge: false },
        status,
        createdAt: '2026-10-28T19:00:00.000Z',
      }),
      { status: 200 },
    );
  const unauthorized = () =>
    new Response(
      JSON.stringify({ code: 'unauthorized', message: 'No', status: 401, requestId: 'r' }),
      { status: 401 },
    );
  const clearsCookie = (response: Response) =>
    /c1rcle\.door-shift\.SESS-1=;.*Max-Age=0/i.test(response.headers.get('set-cookie') ?? '');

  it('reads the scanner token from the cookie and never puts it in the body', async () => {
    mockForward.mockResolvedValue(
      new Response(
        JSON.stringify({
          status: 'invalid',
          denyReason: null,
          denyMessage: null,
          entitlement: null,
        }),
        { status: 200 },
      ),
    );
    await POST(request(lookup, shiftCookie));

    expect(mockForward.mock.calls[0]?.[1].headers).toMatchObject({
      'x-scanner-session-token': 'scn_secret',
    });
    expect(mockForward.mock.calls[0]?.[1].body).toEqual({
      eventId: 'evt_1',
      qrPayload: 'ticket-qr',
    });
  });

  it('reports an ended shift without calling the gateway when the cookie is gone', async () => {
    expect((await POST(request(lookup))).status).toBe(410);
    expect(mockForward).not.toHaveBeenCalled();
  });

  it('turns an ended shift into 410, so the user is not signed out', async () => {
    mockForward.mockResolvedValueOnce(unauthorized()).mockResolvedValueOnce(session('revoked'));
    const response = await POST(request(lookup, shiftCookie));
    expect(response.status).toBe(410);
    expect(clearsCookie(response)).toBe(true);
  });

  it('keeps 401 when the user really is signed out', async () => {
    mockForward.mockResolvedValueOnce(unauthorized()).mockResolvedValueOnce(unauthorized());
    expect((await POST(request(lookup, shiftCookie))).status).toBe(401);
  });

  it('returns the saved draft and continues an active shift', async () => {
    mockForward.mockResolvedValueOnce(draftReply(draft));
    const response = await POST(request(resume, shiftCookie));
    expect(await response.json()).toEqual({ draft });
    expect(response.headers.get('set-cookie')).toBeNull();
    expect(mockForward.mock.calls[0]?.[0]).toBe(
      '/api/v2/door/events/evt_1/draft?deviceId=device_1',
    );
    expect(mockForward.mock.calls[0]?.[1]).toMatchObject({
      method: 'GET',
      headers: { 'x-organization-id': 'org_1' },
    });
  });

  it('returns the ticket but not the shift when the shift ended or its token is gone', async () => {
    mockForward.mockResolvedValueOnce(draftReply({ ...draft, shiftActive: false }));
    const ended = await POST(request(resume, shiftCookie));
    expect(await ended.json()).toEqual({ draft: { ...draft, shiftActive: false } });
    expect(clearsCookie(ended)).toBe(true);

    mockForward.mockResolvedValueOnce(draftReply(draft));
    const noToken = await POST(request(resume));
    expect(await noToken.json()).toEqual({ draft: { ...draft, shiftActive: false } });
  });

  it('answers with no draft when nothing was saved', async () => {
    mockForward.mockResolvedValueOnce(draftReply(null));
    expect(await (await POST(request(resume))).json()).toEqual({ draft: null });
  });

  it('saves only the session id and the ticket text', async () => {
    mockForward.mockResolvedValueOnce(draftReply(draft));
    const response = await POST(
      request(
        {
          operation: 'saveDraft',
          organizationId: 'org_1',
          eventId: 'evt_1',
          sessionId: 'SESS-1',
          qrPayload: 'ticket-qr',
        },
        shiftCookie,
      ),
    );
    expect(response.status).toBe(200);
    expect(mockForward.mock.calls[0]?.[0]).toBe('/api/v2/door/events/evt_1/draft');
    expect(mockForward.mock.calls[0]?.[1]).toMatchObject({ method: 'PUT' });
    expect(mockForward.mock.calls[0]?.[1].body).toEqual({
      sessionId: 'SESS-1',
      qrPayload: 'ticket-qr',
    });
  });

  it('keeps the shift cookie when the scanner service cannot be reached', async () => {
    for (const body of [resume, end]) {
      mockForward.mockRejectedValueOnce(new Error('offline'));
      const response = await POST(request(body, shiftCookie));
      expect(response.status).toBe(502);
      expect(response.headers.get('set-cookie')).toBeNull();
    }
  });

  it('ends the shift on this device even without permission to revoke it', async () => {
    mockForward
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response('{}', { status: 403 }));
    const response = await POST(request(end, shiftCookie));
    expect(response.status).toBe(200);
    expect(clearsCookie(response)).toBe(true);
    expect(mockForward.mock.calls.map((call) => [call[1].method, call[0]])).toEqual([
      ['DELETE', '/api/v2/door/events/evt_1/draft?deviceId=device_1'],
      ['POST', '/api/v2/door/sessions/SESS-1/revoke'],
    ]);
  });
});
