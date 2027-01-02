import type { OrganizationRole } from './organization.js';

/**
 * ─── User panels ─────────────────────────────────────────────────────────────
 * Each panel keeps its accounts in its own table, so one email address can have
 * one account per panel and never two in the same panel.
 */
export const USER_PANELS = ['guest', 'partner', 'scanner', 'admin'] as const;
export type UserPanel = (typeof USER_PANELS)[number];

/** Panels whose accounts can belong to an organization. */
export const STAFF_PANELS = ['partner', 'scanner'] as const satisfies readonly UserPanel[];

export function isUserPanel(value: unknown): value is UserPanel {
  return (USER_PANELS as readonly unknown[]).includes(value);
}

/**
 * Where an invited person's account lives, first choice first. Door staff get a
 * scanner account, unless they already have a partner one: a partner can work
 * the door with the login they have. Everyone else needs a partner account.
 */
export function staffPanelsForRole(role: OrganizationRole): readonly UserPanel[] {
  return role === 'door_supervisor' || role === 'gate_staff' ? ['scanner', 'partner'] : ['partner'];
}
