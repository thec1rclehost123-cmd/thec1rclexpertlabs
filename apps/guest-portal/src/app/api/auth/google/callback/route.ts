import { proxySocialCallback } from '@/lib/bff/social-auth';

import type { NextRequest } from 'next/server';

export function GET(req: NextRequest) {
  return proxySocialCallback(req, 'google');
}
