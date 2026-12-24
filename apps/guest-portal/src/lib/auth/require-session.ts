import 'server-only';

import { unstable_noStore as noStore } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { getServerSession } from '@c1rcle/auth/server-session';
import { getServerEnv } from '@c1rcle/config';

/**
 * `requirePhone`: when `REQUIRE_PHONE_VERIFICATION` is on, a signed-in guest
 * without a verified phone is sent to the one-time phone step first.
 */
export async function requireGuestSession(
  returnTo: string,
  options: { requirePhone?: boolean } = {},
) {
  noStore();
  const session = await getServerSession((await cookies()).toString());
  if (session === null) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  if (
    options.requirePhone === true &&
    getServerEnv().REQUIRE_PHONE_VERIFICATION &&
    session.user.phoneVerified !== true
  ) {
    redirect(`/login?step=phone&next=${encodeURIComponent(returnTo)}`);
  }
  return session;
}
