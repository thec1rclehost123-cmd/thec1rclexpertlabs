const PLACEHOLDER_EMAIL_DOMAIN = '@phone.thec1rcle.invalid';

/**
 * Earlier sign-ups with only a mobile number have no email. The gateway stored an
 * undeliverable placeholder address, so asking them to verify it would trap them.
 */
export function isMobileOnlyAccount(user: { readonly email: string }): boolean {
  return user.email.endsWith(PLACEHOLDER_EMAIL_DOMAIN);
}
