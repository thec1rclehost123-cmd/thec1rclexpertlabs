import { describe, expect, it } from 'vitest';

import { FirestoreSupportTicketRepository } from './firestore-support-ticket-repository.js';

import type { Firestore } from 'firebase-admin/firestore';

/** The few query calls the ticket list makes, over plain rows. */
function fakeQuery(rows: Record<string, unknown>[]) {
  const query = {
    where: (field: string, _operator: string, value: unknown) =>
      fakeQuery(rows.filter((row) => row[field] === value)),
    orderBy: () => query,
    offset: (count: number) => fakeQuery(rows.slice(count)),
    limit: (count: number) => fakeQuery(rows.slice(0, count)),
    count: () => ({ get: async () => ({ data: () => ({ count: rows.length }) }) }),
    get: async () => ({ docs: rows.map((row) => ({ data: () => row })) }),
  };
  return query;
}

const row = (id: string, status: string, priority: string) => ({
  id,
  status,
  priority,
  category: 'other',
  subject: 'Refund question',
  description: '',
  requester: { userId: 'user_1', email: null, organizationId: null },
  assignee: null,
  deletedAt: null,
});

describe('FirestoreSupportTicketRepository.list', () => {
  it('returns the tickets that match every filter', async () => {
    const rows = [row('a', 'open', 'high'), row('b', 'open', 'low'), row('c', 'closed', 'high')];
    const repository = new FirestoreSupportTicketRepository({
      collection: () => fakeQuery(rows),
    } as unknown as Firestore);
    const ids = async (query: Parameters<typeof repository.list>[0]) =>
      (await repository.list(query, { limit: 20 })).items.map((ticket) => ticket.id);

    expect(await ids({ status: 'open' })).toEqual(['a', 'b']);
    expect(await ids({ status: 'open', priority: 'high' })).toEqual(['a']);
    expect(await ids({})).toEqual(['a', 'b', 'c']);
  });
});
