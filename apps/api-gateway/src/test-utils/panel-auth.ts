import { isUserPanel, type UserPanel } from '@c1rcle/core/domain';

import { toWebHeaders, type BetterAuthInstance } from '../plugins/auth.js';

import type { PanelAuth } from '../lib/auth/panel-auth.js';

/**
 * A `PanelAuth` over one fake or in-memory Better Auth instance, for tests that
 * are not about the panels themselves. A session's panel is its user's `role`.
 */
export function panelAuthOf(
  auth: BetterAuthInstance,
  signInPanels: readonly UserPanel[] = ['partner'],
): PanelAuth {
  return {
    for: () => auth,
    signInPanels: () => signInPanels,
    async getSession(request) {
      const found = await auth.api
        .getSession({ headers: toWebHeaders(request.headers) })
        .catch(() => null);
      if (!found?.user) return null;
      const role = (found.user as { role?: unknown }).role;
      const panel = isUserPanel(role) ? role : 'guest';
      return { panel, auth, user: found.user, session: found.session };
    },
  };
}
