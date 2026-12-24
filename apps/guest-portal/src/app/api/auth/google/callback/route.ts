import { finishSocialSignIn } from '@/lib/bff/social-auth';

import type { NextRequest } from 'next/server';

export function GET(req: NextRequest) {
  return finishSocialSignIn(req, 'google');
}
