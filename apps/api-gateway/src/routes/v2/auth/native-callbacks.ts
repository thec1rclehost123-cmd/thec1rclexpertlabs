import { getAppleAuthConfig } from '../../../config/apple-auth.js';
import { getBetterAuthTrustedOrigins, getGatewayConfig } from '../../../config/index.js';
import {
  extendGuestSessionCookie,
  isSessionCookie,
} from '../../../lib/auth/guest-session-cookie.js';
import { NOT_FOUND_MESSAGE } from '../../../lib/user-messages.js';
import { toWebHeaders } from '../../../plugins/auth.js';

import type { BetterAuthInstance } from '../../../plugins/auth.js';
import type { FastifyInstance } from 'fastify';

/** Social sign-in providers offered by the guest panel. */
const SOCIAL_PROVIDERS = ['google', 'apple'] as const;

/** The only fields Apple's form POST may carry forward (Better Auth's callback schema). */
const APPLE_CALLBACK_FIELDS = ['code', 'state', 'user', 'error', 'error_description', 'iss'];

/**
 * Social sign-in belongs to the guest panel, so an email registered as a
 * partner is refused: its new session is ended and never reaches the browser.
 */
async function guestCookies(
  auth: BetterAuthInstance,
  cookies: string[],
): Promise<{ cookies: string[]; partnerEmail: boolean }> {
  const sessionCookie = cookies.filter(isSessionCookie).pop()?.split(';')[0];
  if (!sessionCookie) return { cookies, partnerEmail: false };
  const headers = new Headers({ cookie: sessionCookie });
  const session = await auth.api.getSession({ headers }).catch(() => null);
  const role = (session?.user as { role?: unknown } | undefined)?.role;
  if (role === 'partner') {
    await auth.api.signOut({ headers }).catch(() => undefined);
    return { cookies: cookies.filter((cookie) => !isSessionCookie(cookie)), partnerEmail: true };
  }
  return {
    cookies: role === 'guest' ? cookies.map(extendGuestSessionCookie) : cookies,
    partnerEmail: false,
  };
}

/** Expose only required native callbacks, not Better Auth's full account API. */
export async function registerNativeCallbacks(app: FastifyInstance, auth: BetterAuthInstance) {
  for (const provider of SOCIAL_PROVIDERS) {
    app.post(
      `/${provider}`,
      {
        preHandler: app.rateLimit('SENSITIVE_COMMAND'),
      },
      async (request, reply) => {
        const config = getGatewayConfig();
        const origin = request.headers.origin;
        if (!origin || !getBetterAuthTrustedOrigins(config).includes(origin)) {
          return reply.status(403).send({
            message:
              "Sign-in isn't available from this page. Please open the C1RCLE website and try again.",
          });
        }
        const body = request.body as { next?: unknown } | null;
        const next = body?.next;
        if (
          typeof next !== 'string' ||
          !next.startsWith('/') ||
          next.startsWith('//') ||
          next.includes('\\') ||
          // eslint-disable-next-line no-control-regex -- reject control characters in redirect paths
          /[\u0000-\u001f\u007f]/.test(next) ||
          new URL(next, origin).origin !== origin
        ) {
          return reply
            .status(400)
            .send({ message: "This sign-in link isn't valid. Please go back and try again." });
        }
        const response = await auth.handler(
          new Request(new URL('/api/v2/auth/sign-in/social', config.BETTER_AUTH_URL), {
            method: 'POST',
            headers: {
              ...Object.fromEntries(toWebHeaders(request.headers)),
              'content-type': 'application/json',
            },
            body: JSON.stringify({
              provider,
              callbackURL: new URL(next, origin).href,
              errorCallbackURL: new URL(`/login?reason=${provider}`, origin).href,
              disableRedirect: true,
            }),
          }),
        );
        reply.status(response.status);
        reply.header('cache-control', 'no-store');
        reply.header('content-type', 'application/json');
        const cookies = response.headers.getSetCookie();
        if (cookies.length) reply.header('set-cookie', cookies);
        return reply.send(await response.text());
      },
    );
  }

  for (const path of ['/reset-password/:token', '/callback/google', '/callback/apple']) {
    app.get(path, async (request, reply) => {
      const url = new URL(request.raw.url ?? '', getGatewayConfig().BETTER_AUTH_URL);
      const response = await auth.handler(
        new Request(url, { headers: toWebHeaders(request.headers) }),
      );
      reply.status(response.status);
      for (const [name, value] of response.headers) {
        if (name !== 'set-cookie') reply.header(name, value);
      }
      const { cookies, partnerEmail } = await guestCookies(auth, response.headers.getSetCookie());
      const location = response.headers.get('location');
      if (partnerEmail && location) {
        reply.header('location', new URL('/login?error=partner_email', location).href);
      }
      if (cookies.length > 0) reply.header('set-cookie', cookies);
      reply.header('cache-control', 'no-store');
      return reply.send(await response.text());
    });
  }

  /* Apple answers with a cross-site form POST (`response_mode=form_post`),
   * which carries no SameSite=Lax cookies — so the OAuth state cookie cannot
   * be checked here. Turn it into a top-level GET on the frontend callback
   * (the configured redirect URI), whose proxy then calls GET
   * `/callback/apple` above with the browser's cookies. This is the same
   * POST→GET hop Better Auth performs itself, pointed at the frontend origin
   * that owns the cookies instead of the gateway. */
  await app.register(async (scoped) => {
    scoped.addContentTypeParser(
      'application/x-www-form-urlencoded',
      { parseAs: 'string', bodyLimit: 16 * 1024 },
      (_request, body: string, done) => done(null, Object.fromEntries(new URLSearchParams(body))),
    );
    scoped.post('/callback/apple', async (request, reply) => {
      const apple = getAppleAuthConfig();
      if (!apple) return reply.status(404).send({ message: NOT_FOUND_MESSAGE });
      const fields = (request.body ?? {}) as Record<string, unknown>;
      const target = new URL(apple.redirectURI);
      for (const name of APPLE_CALLBACK_FIELDS) {
        const value = fields[name];
        if (typeof value === 'string' && value.length > 0) target.searchParams.set(name, value);
      }
      reply.header('cache-control', 'no-store');
      return reply.redirect(target.href, 302);
    });
  });
}
