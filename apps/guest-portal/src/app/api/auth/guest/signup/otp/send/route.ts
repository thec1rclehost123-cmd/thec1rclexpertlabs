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

/**
 * Pre-session, like `/api/auth/login`: no CSRF cookie exists yet, so the
 * same-origin check is the guard. The gateway answers 409 when the email or
 * number already has an account, so the form can offer "sign in instead".
 */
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
    gatewayResponse = await forwardToGateway('/api/v2/auth/guest/signup/otp/send', {
      method: 'POST',
      body,
    });
  } catch {
    return gatewayUnreachable();
  }
  const bodyText = await gatewayResponse.text();

  if (!gatewayResponse.ok) {
    return passThroughGatewayError(
      gatewayResponse.status,
      bodyText,
      gatewayResponse.headers.get('retry-after'),
    );
  }

  return NextResponse.json(parseJson(bodyText), { status: 200 });
}
