import { NextResponse } from 'next/server';

import {
  assertSameOrigin,
  errorEnvelope,
  forwardToGateway,
  gatewayUnreachable,
  parseJson,
  passThroughGatewayError,
  stripProtoKeys,
} from '@/lib/bff/auth-proxy';

import type { NextRequest } from 'next/server';

/** Emails a sign-in code. The gateway answers the same for known and unknown addresses. */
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
    const upstream = await forwardToGateway('/api/v2/auth/email-otp/send', {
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
    return payload === undefined ? gatewayUnreachable() : NextResponse.json(payload);
  } catch {
    return gatewayUnreachable();
  }
}
