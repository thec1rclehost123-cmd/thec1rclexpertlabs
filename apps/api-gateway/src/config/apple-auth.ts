import { z } from 'zod';

/** Apple posts the sign-in result to this frontend path (`response_mode=form_post`). */
export const APPLE_CALLBACK_PATH = '/api/auth/apple/callback';

const schema = z
  .object({
    /** Services ID (web) registered with Sign in with Apple. */
    APPLE_CLIENT_ID: z.string().trim().min(1).optional(),
    /** The client-secret JWT signed with the Apple key (rotate before it expires, max 6 months). */
    APPLE_CLIENT_SECRET: z.string().trim().min(1).optional(),
    APPLE_REDIRECT_URI: z.url().optional(),
    /** Optional native app bundle ID, used as the ID-token audience when set. */
    APPLE_APP_BUNDLE_IDENTIFIER: z.string().trim().min(1).optional(),
  })
  .superRefine((value, ctx) => {
    if (
      new Set([
        Boolean(value.APPLE_CLIENT_ID),
        Boolean(value.APPLE_CLIENT_SECRET),
        Boolean(value.APPLE_REDIRECT_URI),
      ]).size > 1
    ) {
      ctx.addIssue({
        code: 'custom',
        message: 'Apple authentication requires client ID, client secret and redirect URI.',
      });
    }
  });

/**
 * Sign in with Apple (guest panel). Optional until configured; a partial
 * configuration fails closed without logging secrets. Apple requires HTTPS
 * redirect URIs, so loopback is not accepted.
 */
export function getAppleAuthConfig(env: NodeJS.ProcessEnv = process.env) {
  const parsed = schema.safeParse(env);
  if (!parsed.success) throw new Error('Invalid Apple authentication configuration.');
  const {
    APPLE_CLIENT_ID: clientId,
    APPLE_CLIENT_SECRET: clientSecret,
    APPLE_REDIRECT_URI: redirectURI,
    APPLE_APP_BUNDLE_IDENTIFIER: appBundleIdentifier,
  } = parsed.data;
  if (redirectURI) {
    const callback = new URL(redirectURI);
    if (
      callback.pathname !== APPLE_CALLBACK_PATH ||
      callback.search ||
      callback.hash ||
      callback.username ||
      callback.password ||
      callback.protocol !== 'https:'
    )
      throw new Error('Invalid Apple authentication callback configuration.');
  }
  return clientId && clientSecret && redirectURI
    ? {
        clientId,
        clientSecret,
        redirectURI,
        ...(appBundleIdentifier ? { appBundleIdentifier } : {}),
      }
    : undefined;
}
