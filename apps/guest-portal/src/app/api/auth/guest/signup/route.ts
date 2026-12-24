import { NextResponse } from 'next/server';

import {
  assertSameOrigin,
  errorEnvelope,
  forwardToGateway,
  gatewayUnreachable,
  guestSessionResponse,
  mintCsrfToken,
  parseJson,
  passThroughGatewayError,
  rescopeSessionCookies,
  setCsrfCookie,
  stripProtoKeys,
} from '@/lib/bff/auth-proxy';

import type { NextRequest } from 'next/server';

export async function POST(req: NextRequest): Promise<NextResponse> {
  const originError = assertSameOrigin(req);
  if (originError !== null) {
    return originError;
  }

  let body: unknown;
  try {
    body = stripProtoKeys(await req.json());
  } catch {
    return errorEnvelope('validation', 'Request body must be valid JSON.', 400);
  }

  let gatewayResponse: Response;
  try {
    gatewayResponse = await forwardToGateway('/api/v2/auth/guest/signup', {
      method: 'POST',
      body,
    });
  } catch {
    return gatewayUnreachable();
  }
  const bodyText = await gatewayResponse.text();

  if (!gatewayResponse.ok) {
    // 400 bad code / 409 already registered / 422 / 429 / 503 carry the
    // gateway's own message; pass them straight through.
    return passThroughGatewayError(
      gatewayResponse.status,
      bodyText,
      gatewayResponse.headers.get('retry-after'),
    );
  }

  const payload = parseJson(bodyText);
  if (payload === undefined) {
    return gatewayUnreachable();
  }
  const res = NextResponse.json(guestSessionResponse(payload), { status: 201 });
  rescopeSessionCookies(gatewayResponse, res, req.nextUrl.protocol === 'https:');
  setCsrfCookie(res, mintCsrfToken(), req.nextUrl.protocol === 'https:');
  return res;
}
