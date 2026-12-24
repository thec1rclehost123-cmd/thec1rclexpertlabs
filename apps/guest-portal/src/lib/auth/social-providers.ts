/** Social sign-in providers and the only origin each may send the browser to. */
export const SOCIAL_PROVIDER_ORIGINS = {
  google: 'https://accounts.google.com',
  apple: 'https://appleid.apple.com',
} as const;

export type SocialProvider = keyof typeof SOCIAL_PROVIDER_ORIGINS;
