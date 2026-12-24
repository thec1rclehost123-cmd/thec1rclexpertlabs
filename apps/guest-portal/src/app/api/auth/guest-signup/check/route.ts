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

/** Whether an email and mobile number are free, asked before a code is texted. */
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
    const upstream = await forwardToGateway('/api/v2/auth/guest/signup/check', {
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
