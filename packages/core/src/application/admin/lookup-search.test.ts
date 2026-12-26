import { describe, expect, it } from 'vitest';

import { canBeDocumentId, searchCandidates } from './lookup-search.js';

const candidate = (id: string, ...searchText: string[]) => ({
  id,
  label: searchText[0] ?? '',
  searchText,
});
const ids = (query: string, ...candidates: ReturnType<typeof candidate>[]) =>
  searchCandidates(candidates, query).map((match) => match.id);

describe('searchCandidates', () => {
  it('ranks an exact name, then a name prefix, then other matches', () => {
    expect(
      ids(
        'blue room',
        candidate('other', 'The Blue Room'),
        candidate('prefix', 'Blue Room Rooftop'),
        candidate('exact', 'Blue Room'),
        candidate('none', 'Blue Lagoon'),
      ),
    ).toEqual(['exact', 'prefix', 'other']);
  });

  it('ignores accents and punctuation, and supports non-Latin names', () => {
    expect(ids('cafe obrien', candidate('a', "Café O'Brien"))).toEqual(['a']);
    expect(ids('AC/DC', candidate('a', 'AC/DC Night'))).toEqual(['a']);
    expect(ids('मुंबई', candidate('a', 'मुंबई क्लब'), candidate('b', 'दिल्ली क्लब'))).toEqual([
      'a',
    ]);
  });

  it('matches nothing when the query is only punctuation', () => {
    expect(ids('---', candidate('a', 'Sky Bar'))).toEqual([]);
  });
});

describe('canBeDocumentId', () => {
  it('rejects values Firestore throws on', () => {
    expect(['AC/DC', '.', '..', '__id__'].map(canBeDocumentId)).toEqual([
      false,
      false,
      false,
      false,
    ]);
    expect(canBeDocumentId('venue_1')).toBe(true);
  });
});
