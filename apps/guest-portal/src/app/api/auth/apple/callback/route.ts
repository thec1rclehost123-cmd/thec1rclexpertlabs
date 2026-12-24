import { NextResponse } from 'next/server';

import { finishSocialSignIn, socialSignInFailure } from '@/lib/bff/social-auth';

import type { NextRequest } from 'next/server';

/** The only fields Apple's form may carry forward (the gateway callback's own list). */
const APPLE_FIELDS = ['code', 'state', 'user', 'error', 'error_description', 'iss'];
const MAX_FORM_BYTES = 16 * 1024;

/**
 * Apple answers with a cross-site form POST, which carries no SameSite=Lax
 * cookies, so the sign-in state cannot be checked here. Turn it into a GET on
 * this same address; the browser then sends the cookies and `GET` checks them.
 */
export async function POST(req: NextRequest) {
  try {
    const raw = await req.text();
    if (raw.length > MAX_FORM_BYTES) return socialSignInFailure(req, 'apple');
    const form = new URLSearchParams(raw);
    const target = new URL('/api/auth/apple/callback', req.url);
    for (const name of APPLE_FIELDS) {
      const value = form.get(name);
      if (value) target.searchParams.set(name, value);
    }
    if (!target.searchParams.has('state')) return socialSignInFailure(req, 'apple');
    const response = NextResponse.redirect(target, 303);
    response.headers.set('cache-control', 'no-store');
    return response;
  } catch {
    return socialSignInFailure(req, 'apple');
  }
}

export function GET(req: NextRequest) {
  return finishSocialSignIn(req, 'apple');
}
