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

/** Creates the guest account once the mobile number is proved, and opens its session. */
export async function POST(req: NextRequest): Promise<NextResponse> {
  const originError = assertSameOrigin(req);
  if (originError !== null) return originError;

  let body: unknown;
  try {
    body = stripProtoKeys(await req.json());
  } catch {
    return errorEnvelope('validation', 'Request body must be valid JSON.', 400);
  }

  try {
    const upstream = await forwardToGateway('/api/v2/auth/guest/signup', {
      method: 'POST',
      body,
    });
    const bodyText = await upstream.text();
    if (!upstream.ok) {
      return passThroughGatewayError(
        upstream.status,
        bodyText,
        upstream.headers.get('retry-after'),
      );
    }
    const payload = parseJson(bodyText);
    if (payload === undefined) return gatewayUnreachable();
    const res = NextResponse.json(guestSessionResponse(payload), { status: 201 });
    rescopeSessionCookies(upstream, res, req.nextUrl.protocol === 'https:');
    setCsrfCookie(res, mintCsrfToken(), req.nextUrl.protocol === 'https:');
    return res;
  } catch {
    return gatewayUnreachable();
  }
}
