import type { UserPanel } from '../../domain/models/user-panel.js';

/** One accounts table per panel. Better Auth writes them (`plugins/auth.ts` in the gateway). */
export const USER_TABLES: Readonly<Record<UserPanel, string>> = {
  guest: 'guest_users',
  partner: 'partner_users',
  scanner: 'scanner_users',
  admin: 'admin_users',
};

/** Login methods and sessions stay shared; each row names its panel. */
export const AUTH_ACCOUNTS_TABLE = 'v2_auth_accounts';
export const AUTH_SESSIONS_TABLE = 'v2_auth_sessions';
export const AUTH_VERIFICATION_TOKENS_TABLE = 'v2_auth_verification_tokens';
