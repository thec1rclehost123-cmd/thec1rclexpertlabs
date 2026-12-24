import { startSocialSignIn } from '@/lib/bff/social-auth';

import type { NextRequest } from 'next/server';

export function POST(req: NextRequest) {
  return startSocialSignIn(req, 'google');
}
