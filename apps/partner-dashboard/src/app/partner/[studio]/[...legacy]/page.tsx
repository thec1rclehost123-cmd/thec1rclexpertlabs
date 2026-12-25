import { notFound } from 'next/navigation';

/**
 * Catch any unknown deep link inside a studio namespace (including legacy
 * URLs left over after the redirect rules run). Respond with a real 404 so
 * the studio's `not-found.tsx` renders and the HTTP status is correct,
 * instead of reviving an old fixture-backed screen.
 */
export default function UnknownStudioRoutePage(): never {
  notFound();
}
