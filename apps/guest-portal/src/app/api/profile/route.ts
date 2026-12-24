import { NextResponse } from 'next/server';

import {
  assertSameOrigin,
  errorEnvelope,
  forwardToGateway,
  parseJson,
  passThroughGatewayError,
} from '@/lib/bff/gateway-proxy';

import type { NextRequest } from 'next/server';

/** Saves the signed-in guest's profile settings (`PATCH /api/v2/profile/details`). */
export async function PATCH(request: NextRequest): Promise<NextResponse> {
  const originError = assertSameOrigin(request);
  if (originError !== null) return originError;
  const body: unknown = await request.json().catch(() => undefined);
  if (body === undefined) return errorEnvelope('bad_request', 'Invalid JSON body.', 400);

  let gatewayResponse: Response;
  try {
    gatewayResponse = await forwardToGateway('/api/v2/profile/details', {
      method: 'PATCH',
      cookie: request.headers.get('cookie'),
      body,
    });
  } catch {
    return errorEnvelope('server', 'Your profile could not be saved right now.', 503);
  }
  const bodyText = await gatewayResponse.text();
  if (!gatewayResponse.ok) return passThroughGatewayError(gatewayResponse.status, bodyText);
  return NextResponse.json(parseJson(bodyText));
}
