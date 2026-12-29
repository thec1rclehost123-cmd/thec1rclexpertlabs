import { isApiClientError } from '@c1rcle/api-client';

/**
 * What to tell a guest when a request fails. The server's own words are used only when it refused
 * the request (a 4xx answer) and said why. Anything else, such as an outage or an answer this site
 * can't read, carries technical text a guest must never see.
 */
export function guestMessage(error: unknown, fallback: string): string {
  if (!isApiClientError(error) || error.status === undefined) return fallback;
  const refused = error.status >= 400 && error.status < 500;
  const isPlaceholder = error.message.startsWith('Request failed with status');
  return refused && error.message !== '' && !isPlaceholder ? error.message : fallback;
}
