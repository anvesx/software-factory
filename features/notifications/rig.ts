/** A notification store in memory, and a caller for the routes, for the tests of this feature. */
import type { Me } from '#contracts/api/console.ts';
import type { ApiRoute } from '#contracts/api/http.ts';
import type { NotificationsView } from '#contracts/api/workspace/notifications.ts';
import type { NotificationStore } from '#contracts/ports/work/notification-store.ts';
import { notificationRoutes } from './routes.ts';

type Asked = { userId: string; before?: string | null; id?: string; upTo?: string };

export function rig(unread = 4, own = true) {
  const asked: Asked[] = [];
  const view: NotificationsView = { items: [], unread, nextBefore: null };
  const store: NotificationStore = {
    list: async (userId, before) => listed(asked, view, userId, before),
    markRead: async (userId, id) => marked(asked, own, userId, id),
    markAllRead: async (userId, upTo) => {
      asked.push({ userId, upTo });
    },
    unread: async () => unread,
  };
  const routes = notificationRoutes(store);
  const me: Me = { id: 'u1', email: 'a@example.com', name: 'A', role: 'viewer' };
  const call = (method: ApiRoute['method'], path: string, input: Partial<Input> = {}) => {
    const route = routes.find((r) => r.method === method && r.path === path);
    if (!route) throw new Error(`Missing route: ${method} ${path}`);
    return route.handle({ me, params: {}, query: {}, body: undefined, ...input });
  };
  return { asked, call, routes };
}

type Input = Parameters<ApiRoute['handle']>[0];

function listed(
  asked: Asked[],
  view: NotificationsView,
  userId: string,
  before: string | null,
): NotificationsView {
  asked.push({ userId, before });
  return view;
}

function marked(asked: Asked[], own: boolean, userId: string, id: string): boolean {
  asked.push({ userId, id });
  return own;
}
