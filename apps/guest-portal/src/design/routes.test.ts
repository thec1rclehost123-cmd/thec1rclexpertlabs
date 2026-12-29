import { describe, expect, it } from 'vitest';

import { DESIGN_GROUPS, designPath, resolveDesign } from './routes';
import { STATES } from './states.js';

describe('design addresses', () => {
  it('lists every designed page once', () => {
    const listed = DESIGN_GROUPS.flatMap((group) => group.links.map((link) => link.name));
    const expected = [...Object.keys(STATES), 'signed-out', 'link-preview'];
    expect([...listed].sort()).toEqual(expected.sort());
  });

  it('opens states, events, venues, hosts and artists', () => {
    expect(resolveDesign(['pay'])).toEqual({ start: 'pay' });
    expect(resolveDesign(['event', 'laser'])).toEqual({ ev: 'laser' });
    expect(resolveDesign(['venue', 'base'])).toEqual({ page: 'venue', who: 'base' });
  });

  it('rejects addresses that are not in the design', () => {
    expect(resolveDesign([])).toBeNull();
    expect(resolveDesign(['nope'])).toBeNull();
    expect(resolveDesign(['toString'])).toBeNull();
    expect(resolveDesign(['event', 'laser', 'extra'])).toBeNull();
  });

  it('gives each page reached by clicking an address that opens it again', () => {
    expect(designPath('event', { ev: 'laser' })).toBe('/design/event/laser');
    expect(designPath('venue', 'base')).toBe('/design/venue/base');
    expect(designPath('tickets', { open: 'l1' })).toBe('/design/tickets');
  });
});
