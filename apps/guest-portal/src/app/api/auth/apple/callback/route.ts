import { NextResponse } from 'next/server';

import { forwardRawToGateway } from '@/lib/bff/auth-proxy';
import { proxySocialCallback, socialFailureUrl } from '@/lib/bff/social-auth';

import type { NextRequest } from 'next/server';

/** This route's own path: the gateway's form_post hop must land back here. */
const CALLBACK_PATH = '/api/auth/apple/callback';
const MAX_FORM_BYTES = 16 * 1024;

/** Second hop: the browser arrives with its cookies — same proxy as Google's callback. */
export function GET(req: NextRequest) {
  return proxySocialCallback(req, 'apple');
}

/**
 * First hop: Apple answers with a cross-site `form_post`, which carries no
 * SameSite=Lax cookies (so no same-origin check here — Apple is the sender).
 * Forward the raw form to the gateway, which validates it and answers with a
 * redirect back to `GET` on this route; pass that redirect straight through.
 */
export async function POST(req: NextRequest) {
  // 303: a failed POST must land on the login page as a GET.
  const failure = () => NextResponse.redirect(socialFailureUrl(req, 'apple'), 303);
  try {
    const contentType = req.headers.get('content-type') ?? '';
    if (!contentType.toLowerCase().startsWith('application/x-www-form-urlencoded')) {
      return failure();
    }
    const body = await req.text();
    if (body.length > MAX_FORM_BYTES) return failure();

    const upstream = await forwardRawToGateway('/api/v2/auth/callback/apple', body, contentType);
    const location = upstream.headers.get('location');
    if (!location || upstream.status < 300 || upstream.status >= 400) return failure();
    const target = new URL(location, req.url);
    if (
      (target.protocol !== 'https:' && target.protocol !== 'http:') ||
      target.pathname !== CALLBACK_PATH
    ) {
      return failure();
    }
    const response = NextResponse.redirect(target, upstream.status);
    response.headers.set('cache-control', 'no-store');
    return response;
  } catch {
    return failure();
  }
}
