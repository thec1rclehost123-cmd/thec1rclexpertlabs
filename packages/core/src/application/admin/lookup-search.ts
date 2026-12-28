import type { LookupCandidate } from '../../domain/ports/repositories.js';

/** Shorter queries match too much to be useful, so they return only a hint. */
export const LOOKUP_MIN_CHARS = 3;

/** Records read per collection for one name search (Firestore has no substring query). */
export const LOOKUP_SCAN_LIMIT = 1000;

/** Matches returned per record type, so one busy type cannot bury the others. */
export const LOOKUP_MAX_PER_TYPE = 20;

export const LOOKUP_EXAMPLES =
  'Type part of a venue, event, host or user name (e.g. "sky bar"), a user email ' +
  '(e.g. "guest@example.com"), a full booking reference (e.g. "C1-1A2B3-C4D5E-6F7A8-B9C0D"), ' +
  'or any exact ID shown in the panel.';

/** Case, accents and punctuation never decide a match: "Café-Bar" → "cafebar". */
function searchWords(text: string): string[] {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split(/\s+/)
    .map((word) => word.replace(/[^\p{L}\p{N}\p{M}]/gu, ''))
    .filter((word) => word !== '');
}

/** True when the texts together contain every typed word, in any order. */
export function matchesText(texts: readonly (string | null | undefined)[], query: string): boolean {
  const words = searchWords(query);
  if (words.length === 0) return false;
  const haystack = texts.map((text) => searchWords(text ?? '').join(' ')).join(' ');
  return words.every((word) => haystack.includes(word));
}

/**
 * Candidates containing every typed word, in any order, best match first:
 * exact name, then name starting with the query, then everything else.
 */
export function searchCandidates(
  candidates: readonly LookupCandidate[],
  query: string,
): LookupCandidate[] {
  const words = searchWords(query);
  if (words.length === 0) return [];
  const phrase = words.join(' ');

  const matches: { candidate: LookupCandidate; name: string; rank: number }[] = [];
  for (const candidate of candidates) {
    if (!matchesText(candidate.searchText, query)) continue;
    const name = searchWords(candidate.searchText[0] ?? '').join(' ');
    const rank = name === phrase ? 0 : name.startsWith(phrase) ? 1 : 2;
    matches.push({ candidate, name, rank });
  }
  return matches
    .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name))
    .map((match) => match.candidate);
}

/** Firestore throws on these as document ids, and "AC/DC Night" is a valid name to type. */
export function canBeDocumentId(value: string): boolean {
  return !value.includes('/') && value !== '.' && value !== '..' && !/^__.*__$/.test(value);
}
