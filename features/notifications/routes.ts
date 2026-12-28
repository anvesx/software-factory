/** The bell's routes: the person's notifications, and marking them read. Always the signed-in person's own. */
import type { ApiRoute } from '#contracts/api/http.ts';
import { BadRequest, NotFound } from '#contracts/api/http.ts';
import type { NotificationsView, ReadResult } from '#contracts/api/workspace/notifications.ts';
import type { NotificationStore } from '#contracts/ports/work/notification-store.ts';

const PAGE = 30;
const ID = /^[1-9]\d{0,17}$/;
const BASE = '/api/notifications';

export function notificationRoutes(store: NotificationStore): ApiRoute[] {
  return [listRoute(store), readRoute(store), readAllRoute(store)];
}

function listRoute(store: NotificationStore): ApiRoute {
  return {
    method: 'GET',
    path: BASE,
    needs: 'view',
    handle: async ({ me, query }): Promise<NotificationsView> =>
      store.list(me.id, query.before === undefined ? null : digits(query.before, 'before'), PAGE),
  };
}

function digits(value: unknown, name: string): string {
  if (typeof value !== 'string' || !ID.test(value))
    throw new BadRequest(`${name} must be a number.`);
  return value;
}

function readRoute(store: NotificationStore): ApiRoute {
  return {
    method: 'POST',
    path: `${BASE}/:id/read`,
    needs: 'view',
    async handle({ me, params }): Promise<ReadResult> {
      if (!(await store.markRead(me.id, digits(params.id, 'id')))) {
        throw new NotFound('There is no such notification.');
      }
      return { unread: await store.unread(me.id) };
    },
  };
}

function readAllRoute(store: NotificationStore): ApiRoute {
  return {
    method: 'POST',
    path: `${BASE}/read-all`,
    needs: 'view',
    async handle({ me, body }): Promise<ReadResult> {
      const upTo =
        typeof body === 'object' && body !== null ? (body as { upTo?: unknown }).upTo : '';
      await store.markAllRead(me.id, digits(upTo, 'upTo'));
      return { unread: await store.unread(me.id) };
    },
  };
}
