import { describe, expect, it } from 'vitest';

import { panelsForOldAccount, type PanelFacts } from './panel-user-migration.js';

const facts = (overrides: Partial<PanelFacts>): PanelFacts => ({
  role: 'partner',
  isAdmin: false,
  staffRoles: [],
  hasPartnerApplication: false,
  usesGuestPanel: false,
  ...overrides,
});

describe('which panels an old account belongs to', () => {
  it.each<[string, Partial<PanelFacts>, string[]]>([
    ['a guest', { role: 'guest' }, ['guest']],
    ['a partner who has not applied yet', {}, ['partner']],
    ['a workspace owner', { staffRoles: ['owner'] }, ['partner']],
    ['door staff', { staffRoles: ['gate_staff', 'door_supervisor'] }, ['scanner']],
    [
      'door staff at one venue, manager at another',
      { staffRoles: ['gate_staff', 'manager'] },
      ['partner'],
    ],
    [
      'door staff who applied as a partner',
      { staffRoles: ['gate_staff'], hasPartnerApplication: true },
      ['partner'],
    ],
    ['a guest who joined a team', { role: 'guest', staffRoles: ['manager'] }, ['guest', 'partner']],
    ['a partner who bought tickets', { usesGuestPanel: true }, ['guest', 'partner']],
    ['an admin who signed up as a guest', { role: 'guest', isAdmin: true }, ['guest', 'admin']],
    ['an admin who signed up as a partner but never was one', { isAdmin: true }, ['admin']],
    [
      'an admin who owns a workspace',
      { isAdmin: true, staffRoles: ['owner'] },
      ['partner', 'admin'],
    ],
    ['an account with no role', { role: undefined }, ['guest']],
  ])('%s', (_name, overrides, expected) => {
    expect(panelsForOldAccount(facts(overrides))).toEqual(expected);
  });
});
