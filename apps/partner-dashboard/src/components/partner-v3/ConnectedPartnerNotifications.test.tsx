import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  loadPartnerInbox,
  markAllPartnerNotificationsRead,
  markPartnerNotificationRead,
} from '@/lib/notifications/partner-inbox-repository';

import {
  ConnectedPartnerNotifications,
  notificationActionHref,
} from './ConnectedPartnerNotifications';

vi.mock('@/lib/notifications/partner-inbox-repository', () => ({
  loadPartnerInbox: vi.fn(),
  markAllPartnerNotificationsRead: vi.fn(),
  markPartnerNotificationRead: vi.fn(),
}));

vi.mock('@c1rcle/icons', () => ({
  CloseIcon: () => <svg aria-hidden="true" />,
  NotificationIcon: () => <svg aria-hidden="true" />,
}));

const item = {
  id: 'notification_1',
  recipientId: 'promoter_org_1',
  recipientType: 'promoter' as const,
  type: 'promoter_assignment.invited',
  title: 'New campaign invitation',
  body: 'A Host invited your organization to promote an event.',
  read: false,
  readAt: null,
  data: { assignmentId: 'assignment_1' },
  action: null,
  priority: 'normal' as const,
  createdAt: '2026-10-28T12:00:00.000Z',
};

const page = (overrides: Record<string, unknown> = {}) => ({
  items: [item],
  pageInfo: { page: 1, pageSize: 10, total: 1, hasNextPage: false },
  nextCursor: null,
  unreadCount: 1,
  ...overrides,
});

const mockLoad = vi.mocked(loadPartnerInbox);
const mockMark = vi.mocked(markPartnerNotificationRead);
const mockMarkAll = vi.mocked(markAllPartnerNotificationsRead);

beforeEach(() => {
  mockLoad.mockReset();
  mockMark.mockReset();
  mockMarkAll.mockReset();
});

describe('ConnectedPartnerNotifications', () => {
  it('routes actionable Host and Venue notifications to their current request views', () => {
    const slotRequest = {
      ...item,
      action: { resourceType: 'slot_request' as const, resourceId: 'request / 1' },
    };
    const partnership = {
      ...item,
      action: { resourceType: 'partnership' as const, resourceId: 'partnership_1' },
    };

    expect(notificationActionHref(slotRequest, 'host')).toBe(
      '/partner/host/slot-requests?request=request%20%2F%201',
    );
    expect(notificationActionHref(slotRequest, 'venue')).toBe(
      '/partner/venue/slot-requests?request=request%20%2F%201',
    );
    expect(notificationActionHref(partnership, 'host')).toBe(
      '/partner/host/partners?view=requests',
    );
  });

  it('routes older partnership notifications without an action to the request inbox', () => {
    const oldPartnershipNotification = {
      ...item,
      recipientType: 'host' as const,
      type: 'partnership.requested',
      action: null,
    };

    expect(notificationActionHref(oldPartnershipNotification, 'host')).toBe(
      '/partner/host/partners?view=requests',
    );
    expect(notificationActionHref(oldPartnershipNotification, 'venue')).toBe(
      '/partner/venue/partners?view=requests',
    );
    expect(notificationActionHref(oldPartnershipNotification, 'promoter')).toBeNull();
    expect(notificationActionHref(item, 'host')).toBeNull();
  });

  it('opens the event from a notification about it', () => {
    const live = { ...item, type: 'event.published', data: { eventId: 'event / 1' } };

    expect(notificationActionHref(live, 'venue')).toBe('/partner/venue/events/event%20%2F%201');
    expect(notificationActionHref(live, 'host')).toBe('/partner/host/events/event%20%2F%201');
    expect(notificationActionHref({ ...live, data: {} }, 'venue')).toBeNull();
  });

  it('routes promoter connection actions to the role-appropriate partner view', () => {
    const notification = {
      ...item,
      action: { resourceType: 'promoter_connection' as const, resourceId: 'connection_1' },
    };

    expect(notificationActionHref(notification, 'promoter')).toBe(
      '/partner/promoter/partners?tab=incoming',
    );
    expect(notificationActionHref(notification, 'host')).toBe(
      '/partner/host/partners?tab=promoters&view=requests',
    );
    expect(notificationActionHref({ ...item, action: null }, 'host')).toBeNull();
  });

  it('loads the organization inbox in a drawer and marks an item read', async () => {
    const user = userEvent.setup();
    mockLoad.mockResolvedValue(page());
    mockMark.mockResolvedValue({ ...item, read: true, readAt: '2026-10-28T12:05:00.000Z' });

    render(<ConnectedPartnerNotifications organizationId="promoter_org_1" studioRole="promoter" />);
    await user.click(screen.getByRole('button', { name: 'Notifications' }));

    expect(await screen.findByText('New campaign invitation')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Notifications' })).toBeInTheDocument();
    expect(mockLoad).toHaveBeenCalledWith('promoter_org_1', 20);
    await user.click(screen.getByRole('button', { name: 'Mark New campaign invitation as read' }));
    expect(mockMark).toHaveBeenCalledWith('promoter_org_1', 'notification_1');
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Mark New campaign invitation as read' }),
      ).not.toBeInTheDocument(),
    );
    expect(screen.queryByRole('link', { name: 'View all notifications' })).not.toBeInTheDocument();
  });

  it('filters unread items and loads older pages inside the drawer', async () => {
    const user = userEvent.setup();
    const readItem = { ...item, id: 'notification_2', title: 'Old update', read: true };
    mockLoad
      .mockResolvedValueOnce(
        page({
          items: [item, readItem],
          nextCursor: 'cursor_2',
          pageInfo: { page: 1, pageSize: 20, total: 3, hasNextPage: true },
        }),
      )
      .mockResolvedValueOnce(
        page({ items: [{ ...readItem, id: 'notification_3', title: 'Older update' }] }),
      );
    render(<ConnectedPartnerNotifications organizationId="promoter_org_1" studioRole="promoter" />);
    await user.click(screen.getByRole('button', { name: 'Notifications' }));
    expect(await screen.findByText('Old update')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Unread' }));
    expect(screen.queryByText('Old update')).not.toBeInTheDocument();
    expect(screen.getByText('New campaign invitation')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'All' }));
    await user.click(screen.getByRole('button', { name: 'Load older notifications' }));
    expect(await screen.findByText('Older update')).toBeInTheDocument();
    expect(mockLoad).toHaveBeenLastCalledWith('promoter_org_1', 20, 'cursor_2');
  });

  it('closes the drawer on Escape', async () => {
    const user = userEvent.setup();
    mockLoad.mockResolvedValue(page());
    render(<ConnectedPartnerNotifications organizationId="promoter_org_1" studioRole="promoter" />);
    await user.click(screen.getByRole('button', { name: 'Notifications' }));
    expect(await screen.findByRole('dialog', { name: 'Notifications' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Notifications' })).not.toBeInTheDocument();
  });

  it('shows an explicit retry state when the inbox read fails', async () => {
    const user = userEvent.setup();
    mockLoad
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce(page({ items: [], unreadCount: 0 }));
    render(<ConnectedPartnerNotifications organizationId="promoter_org_1" studioRole="promoter" />);

    await user.click(screen.getByRole('button', { name: 'Notifications' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Notifications could not be loaded');
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('No notifications yet.')).toBeInTheDocument();
  });
});
