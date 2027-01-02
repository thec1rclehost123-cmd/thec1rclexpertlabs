import { USER_PANELS } from '@c1rcle/core/domain';

import type { EmailSender, UserPanel } from '@c1rcle/core/domain';
import type { Firestore } from '@c1rcle/core/infrastructure';

import { parsePanelApiHosts, type GatewayConfig } from '../../config/index.js';
import { buildBetterAuth, toWebHeaders, type BetterAuthInstance } from '../../plugins/auth.js';

import type { SmsSender } from './sms-sender.js';
import type { FastifyRequest } from 'fastify';

/**
 * ─── One login system per panel ──────────────────────────────────────────────
 * Every panel has its own accounts table, so each gets its own Better Auth
 * instance. This picks the right one for a request:
 *
 *  - a signed-in request: the session row names its panel;
 *  - a sign-in: the API address the panel calls (`PANEL_API_HOSTS`), because
 *    the frontends send only an email and a password.
 *
 * At the shared address there is nothing to tell the panels apart by, so a
 * sign-in is tried against each of them in `SHARED_ADDRESS_ORDER`.
 */

type PanelRequest = Pick<FastifyRequest, 'hostname' | 'headers'>;

export interface PanelSession {
  panel: UserPanel;
  auth: BetterAuthInstance;
  user: NonNullable<Awaited<ReturnType<BetterAuthInstance['api']['getSession']>>>['user'];
  session: NonNullable<Awaited<ReturnType<BetterAuthInstance['api']['getSession']>>>['session'];
}

export interface PanelAuth {
  for(panel: UserPanel): BetterAuthInstance;
  /** The panels whose accounts may sign in on this request, first choice first. */
  signInPanels(request: PanelRequest): readonly UserPanel[];
  /** The caller's session, or null when signed out or signed in to another panel. */
  getSession(request: PanelRequest): Promise<PanelSession | null>;
}

/**
 * Whose accounts work at each panel's own address. Partners and door staff can
 * use both the dashboard and the scanner: an invited person accepts on the
 * dashboard, and a venue owner can work the door.
 */
const PANELS_AT: Readonly<Record<UserPanel, readonly UserPanel[]>> = {
  guest: ['guest'],
  partner: ['partner', 'scanner'],
  scanner: ['scanner', 'partner'],
  admin: ['admin'],
};

/** Guests come last: the Guest panel signs in with a code or Google, not a password. */
const SHARED_ADDRESS_ORDER: readonly UserPanel[] = ['partner', 'scanner', 'admin', 'guest'];

export function createPanelAuth(
  instances: Readonly<Record<UserPanel, BetterAuthInstance>>,
  options: {
    /** API hostname -> panel. */
    hosts?: ReadonlyMap<string, UserPanel>;
    /** Frontend origin -> panel, for the few calls that carry an `Origin`. */
    origins?: ReadonlyMap<string, UserPanel>;
  } = {},
): PanelAuth {
  const panelOf = (request: PanelRequest): UserPanel | undefined =>
    options.hosts?.get(request.hostname?.toLowerCase()) ??
    options.origins?.get(request.headers.origin ?? '');

  const signInPanels = (request: PanelRequest): readonly UserPanel[] => {
    const panel = panelOf(request);
    return panel ? PANELS_AT[panel] : SHARED_ADDRESS_ORDER;
  };

  return {
    for: (panel) => instances[panel],
    signInPanels,
    async getSession(request) {
      if (!request.headers.cookie && !request.headers.authorization) return null;
      const headers = toWebHeaders(request.headers);
      const panel = panelOf(request);
      // An instance only sees its own panel's sessions, so at most one answers.
      for (const candidate of panel ? PANELS_AT[panel] : USER_PANELS) {
        const auth = instances[candidate];
        const found = await auth.api.getSession({ headers }).catch(() => null);
        if (found?.user)
          return { panel: candidate, auth, user: found.user, session: found.session };
      }
      return null;
    },
  };
}

export function buildPanelAuth(
  gw: GatewayConfig,
  db: Firestore,
  emailSender: EmailSender,
  smsSender?: SmsSender,
): PanelAuth {
  const build = (panel: UserPanel) => buildBetterAuth(gw, db, emailSender, smsSender, panel);
  const origins = new Map<string, UserPanel>();
  if (gw.GUEST_PORTAL_URL) origins.set(new URL(gw.GUEST_PORTAL_URL).origin, 'guest');
  if (gw.PARTNER_DASHBOARD_URL) origins.set(new URL(gw.PARTNER_DASHBOARD_URL).origin, 'partner');
  return createPanelAuth(
    {
      guest: build('guest'),
      partner: build('partner'),
      scanner: build('scanner'),
      admin: build('admin'),
    },
    { hosts: parsePanelApiHosts(gw.PANEL_API_HOSTS), origins },
  );
}
