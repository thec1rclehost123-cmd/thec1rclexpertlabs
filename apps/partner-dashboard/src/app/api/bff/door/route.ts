import { NextResponse } from 'next/server';
import { z } from 'zod';

import {
  confirmCoupleBodySchema,
  doorDraftQuerySchema,
  doorDraftResponseSchema,
  doorDraftSaveBodySchema,
  eventCodeCreateBodySchema,
  eventCodeDtoSchema,
  eventCodeListResponseSchema,
  opaqueIdSchema,
  revokeReasonBodySchema,
  scanRequestSchema,
  scanResponseSchema,
  scannerSessionCreateBodySchema,
  startShiftResponseSchema,
  ticketLookupResponseSchema,
  ticketAddonRedemptionRequestSchema,
  ticketAddonRedemptionResponseSchema,
} from '@c1rcle/contracts';

import {
  assertCsrf,
  assertSameOrigin,
  errorEnvelope,
  forwardToGateway,
  gatewayAuthInit,
  parseJson,
  passThroughGatewayError,
} from '@/lib/bff/auth-proxy';
import {
  clearDoorShiftCookie,
  readDoorShiftToken,
  setDoorShiftCookie,
} from '@/lib/bff/door-shift-cookie';

import type { DoorDraftDto } from '@c1rcle/contracts';
import type { NextRequest } from 'next/server';

/**
 * A shift is named by `sessionId`, and its token is read from the httpOnly
 * cookie. `sessionToken` is still accepted from pages opened before that.
 */
const shiftCredentialShape = {
  sessionId: opaqueIdSchema.optional(),
  sessionToken: z.string().min(1).optional(),
};

const requestSchema = z.discriminatedUnion('operation', [
  z.object({
    operation: z.literal('codesList'),
    organizationId: opaqueIdSchema,
    eventId: opaqueIdSchema,
  }),
  z.object({
    operation: z.literal('codesCreate'),
    organizationId: opaqueIdSchema,
    eventId: opaqueIdSchema,
    idempotencyKey: z.string().regex(/^[A-Za-z0-9_-]{8,128}$/),
    ...eventCodeCreateBodySchema.shape,
  }),
  z.object({
    operation: z.literal('codeRevoke'),
    organizationId: opaqueIdSchema,
    codeId: opaqueIdSchema,
    ...revokeReasonBodySchema.shape,
  }),
  z.object({
    operation: z.literal('start'),
    organizationId: opaqueIdSchema,
    idempotencyKey: z.string().regex(/^[A-Za-z0-9_-]{8,128}$/),
    ...scannerSessionCreateBodySchema.shape,
  }),
  z.object({
    operation: z.literal('lookup'),
    organizationId: opaqueIdSchema,
    ...shiftCredentialShape,
    ...scanRequestSchema.shape,
  }),
  z.object({
    operation: z.literal('scan'),
    organizationId: opaqueIdSchema,
    idempotencyKey: z.string().regex(/^[A-Za-z0-9_-]{8,128}$/),
    ...shiftCredentialShape,
    ...scanRequestSchema.shape,
  }),
  z.object({
    operation: z.literal('confirm'),
    organizationId: opaqueIdSchema,
    idempotencyKey: z.string().regex(/^[A-Za-z0-9_-]{8,128}$/),
    ...shiftCredentialShape,
    ...confirmCoupleBodySchema.shape,
  }),
  z.object({
    operation: z.literal('redeemAddon'),
    organizationId: opaqueIdSchema,
    idempotencyKey: z.string().regex(/^[A-Za-z0-9_-]{8,128}$/),
    ...shiftCredentialShape,
    ...ticketAddonRedemptionRequestSchema.shape,
  }),
  z.object({
    operation: z.literal('resume'),
    organizationId: opaqueIdSchema,
    eventId: opaqueIdSchema,
    ...doorDraftQuerySchema.shape,
  }),
  z.object({
    operation: z.literal('saveDraft'),
    organizationId: opaqueIdSchema,
    eventId: opaqueIdSchema,
    ...doorDraftSaveBodySchema.shape,
  }),
  z.object({
    operation: z.literal('end'),
    organizationId: opaqueIdSchema,
    eventId: opaqueIdSchema,
    sessionId: opaqueIdSchema,
    ...doorDraftQuerySchema.shape,
  }),
]);

/** 410, not 401: the browser signs the user out on a 401. */
function shiftEnded(sessionId?: string): NextResponse {
  const res = errorEnvelope(
    'shift_ended',
    'Your door shift has ended. Enter the door code to start again.',
    410,
  );
  if (sessionId !== undefined) clearDoorShiftCookie(res, sessionId);
  return res;
}

function scannerUnavailable(): NextResponse {
  return errorEnvelope('server', 'The scanner service is unavailable.', 502);
}

function invalidScannerResponse(): NextResponse {
  return errorEnvelope('server', 'The scanner response was invalid.', 502);
}

async function passThrough(response: Response): Promise<NextResponse> {
  return passThroughGatewayError(
    response.status,
    await response.text(),
    response.headers.get('retry-after'),
  );
}

function forwardDoor(
  req: NextRequest,
  organizationId: string,
  path: string,
  init: { readonly method: 'GET' | 'POST' | 'PUT' | 'DELETE'; readonly body?: unknown },
): Promise<Response | null> {
  const { cookie, headers } = gatewayAuthInit(req);
  return forwardToGateway(`/api/v2/door/${path}`, {
    ...init,
    cookie,
    headers: { ...headers, 'x-organization-id': organizationId },
  }).catch(() => null);
}

function draftPath(eventId: string, deviceId?: string): string {
  const path = `events/${encodeURIComponent(eventId)}/draft`;
  return deviceId === undefined ? path : `${path}?deviceId=${encodeURIComponent(deviceId)}`;
}

async function draftResponse(
  response: Response,
): Promise<{ readonly draft: DoorDraftDto | null } | null> {
  try {
    const parsed = doorDraftResponseSchema.safeParse(parseJson(await response.text()));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Reads the saved draft. The shift only continues if this device has its token. */
async function resumeShift(
  req: NextRequest,
  body: { readonly organizationId: string; readonly eventId: string; readonly deviceId: string },
): Promise<NextResponse> {
  const path = draftPath(body.eventId, body.deviceId);
  const response = await forwardDoor(req, body.organizationId, path, { method: 'GET' });
  if (response === null) return scannerUnavailable();
  if (!response.ok) return passThrough(response);
  const saved = await draftResponse(response);
  if (saved === null) return invalidScannerResponse();
  const { draft } = saved;
  const shiftActive =
    draft !== null && draft.shiftActive && readDoorShiftToken(req, draft.sessionId) !== null;
  const res = NextResponse.json(
    { draft: draft === null ? null : { ...draft, shiftActive } },
    { headers: { 'cache-control': 'private, no-store' } },
  );
  if (draft !== null && !shiftActive) clearDoorShiftCookie(res, draft.sessionId);
  return res;
}

async function saveDraft(
  req: NextRequest,
  body: {
    readonly organizationId: string;
    readonly eventId: string;
    readonly sessionId: string;
    readonly qrPayload: string;
  },
): Promise<NextResponse> {
  const response = await forwardDoor(req, body.organizationId, draftPath(body.eventId), {
    method: 'PUT',
    body: { sessionId: body.sessionId, qrPayload: body.qrPayload },
  });
  if (response === null) return scannerUnavailable();
  if (!response.ok) return passThrough(response);
  const saved = await draftResponse(response);
  if (saved === null) return invalidScannerResponse();
  return NextResponse.json(saved, { headers: { 'cache-control': 'private, no-store' } });
}

async function endShift(
  req: NextRequest,
  body: {
    readonly organizationId: string;
    readonly eventId: string;
    readonly sessionId: string;
    readonly deviceId: string;
  },
): Promise<NextResponse> {
  const path = draftPath(body.eventId, body.deviceId);
  const removed = await forwardDoor(req, body.organizationId, path, { method: 'DELETE' });
  if (removed === null) return scannerUnavailable();
  if (!removed.ok) return passThrough(removed);
  // Closing the session needs manager access. Other door staff still leave the
  // shift on this device, and the backend expires the session by itself.
  await forwardDoor(
    req,
    body.organizationId,
    `sessions/${encodeURIComponent(body.sessionId)}/revoke`,
    { method: 'POST', body: { reason: 'Shift ended in Partner Dashboard.' } },
  );
  const res = NextResponse.json(
    { ended: true },
    { headers: { 'cache-control': 'private, no-store' } },
  );
  clearDoorShiftCookie(res, body.sessionId);
  return res;
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const originError = assertSameOrigin(req);
  if (originError !== null) return originError;
  const csrfError = assertCsrf(req);
  if (csrfError !== null) return csrfError;

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return errorEnvelope('validation', 'A valid scanner request is required.', 400);
  }
  const parsed = requestSchema.safeParse(raw);
  if (!parsed.success) {
    return errorEnvelope('validation', 'A valid scanner request is required.', 400);
  }
  const body = parsed.data;
  if (body.operation === 'resume') return resumeShift(req, body);
  if (body.operation === 'saveDraft') return saveDraft(req, body);
  if (body.operation === 'end') return endShift(req, body);

  const shiftSessionId = 'sessionId' in body ? body.sessionId : undefined;
  const shiftToken =
    ('sessionToken' in body ? body.sessionToken : undefined) ??
    (shiftSessionId === undefined ? null : readDoorShiftToken(req, shiftSessionId));
  const needsShift =
    body.operation === 'lookup' ||
    body.operation === 'scan' ||
    body.operation === 'confirm' ||
    body.operation === 'redeemAddon';
  if (needsShift && shiftToken === null) return shiftEnded(shiftSessionId);

  const { cookie, headers } = gatewayAuthInit(req);
  const route =
    body.operation === 'codesList'
      ? `/api/v2/events/${encodeURIComponent(body.eventId)}/door-codes`
      : body.operation === 'codesCreate'
        ? `/api/v2/events/${encodeURIComponent(body.eventId)}/door-codes`
        : body.operation === 'codeRevoke'
          ? `/api/v2/door-codes/${encodeURIComponent(body.codeId)}/revoke`
          : body.operation === 'start'
            ? '/api/v2/door/sessions'
            : body.operation === 'lookup'
              ? '/api/v2/door/lookup'
              : body.operation === 'scan'
                ? '/api/v2/door/check-ins'
                : body.operation === 'confirm'
                  ? '/api/v2/door/check-ins/confirm'
                  : '/api/v2/door/ticket-addons/redeem';
  const payload = { ...body } as Record<string, unknown>;
  delete payload['operation'];
  delete payload['organizationId'];
  delete payload['sessionId'];
  delete payload['sessionToken'];
  delete payload['idempotencyKey'];
  if (body.operation === 'codesList' || body.operation === 'codesCreate') delete payload['eventId'];
  if (body.operation === 'codeRevoke') delete payload['codeId'];
  const response = await forwardToGateway(route, {
    method: body.operation === 'codesList' ? 'GET' : 'POST',
    ...(body.operation === 'codesList' ? {} : { body: payload }),
    cookie,
    headers: {
      ...headers,
      'x-organization-id': body.organizationId,
      ...(needsShift && shiftToken !== null ? { 'x-scanner-session-token': shiftToken } : {}),
      ...('idempotencyKey' in body ? { 'idempotency-key': body.idempotencyKey } : {}),
    },
  }).catch(() => null);

  if (response === null) return scannerUnavailable();
  if (response.status === 401 && needsShift && shiftSessionId !== undefined) {
    // The gateway answers 401 both for an ended shift and for a signed-out
    // user. Only the second one also refuses to read the session.
    const session = await forwardDoor(
      req,
      body.organizationId,
      `sessions/${encodeURIComponent(shiftSessionId)}`,
      { method: 'GET' },
    );
    if (session === null) return scannerUnavailable();
    if (session.status !== 401) return shiftEnded(shiftSessionId);
  }
  const responseText = await response.text();
  if (!response.ok)
    return passThroughGatewayError(
      response.status,
      responseText,
      response.headers.get('retry-after'),
    );

  const schema =
    body.operation === 'codesList'
      ? eventCodeListResponseSchema
      : body.operation === 'codesCreate'
        ? eventCodeDtoSchema
        : body.operation === 'codeRevoke'
          ? eventCodeDtoSchema
          : body.operation === 'start'
            ? startShiftResponseSchema
            : body.operation === 'lookup'
              ? ticketLookupResponseSchema
              : body.operation === 'redeemAddon'
                ? ticketAddonRedemptionResponseSchema
                : scanResponseSchema;
  try {
    const result = schema.safeParse(parseJson(responseText));
    if (!result.success) return errorEnvelope('server', 'The scanner response was invalid.', 502);
    const res = NextResponse.json(result.data, {
      status: response.status,
      headers: { 'cache-control': 'private, no-store' },
    });
    if (body.operation === 'start') {
      setDoorShiftCookie(res, startShiftResponseSchema.parse(result.data));
    }
    return res;
  } catch {
    return errorEnvelope('server', 'The scanner response was invalid.', 502);
  }
}
