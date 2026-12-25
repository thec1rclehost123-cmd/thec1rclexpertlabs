import { getClientEnv } from '@c1rcle/config';

import type { NextRequest, NextResponse } from 'next/server';

/**
 * Holds a scanner session token between page loads. httpOnly keeps it out of
 * reach of page scripts, and the path limits it to the Door Mode BFF route.
 */
const COOKIE_PATH = '/api/bff/door';

export function doorShiftCookieName(sessionId: string): string {
  return `c1rcle.door-shift.${sessionId}`;
}

export function readDoorShiftToken(req: NextRequest, sessionId: string): string | null {
  const token = req.cookies.get(doorShiftCookieName(sessionId))?.value;
  return token === undefined || token.length === 0 ? null : token;
}

function options() {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: getClientEnv().NEXT_PUBLIC_ENVIRONMENT === 'production',
    path: COOKIE_PATH,
  } as const;
}

export function setDoorShiftCookie(
  res: NextResponse,
  shift: {
    readonly sessionId: string;
    readonly sessionToken: string;
    readonly sessionExpiresAt: string;
  },
): void {
  res.cookies.set(doorShiftCookieName(shift.sessionId), shift.sessionToken, {
    ...options(),
    expires: new Date(shift.sessionExpiresAt),
  });
}

export function clearDoorShiftCookie(res: NextResponse, sessionId: string): void {
  res.cookies.set(doorShiftCookieName(sessionId), '', { ...options(), maxAge: 0 });
}
