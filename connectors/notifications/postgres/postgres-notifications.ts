/** A person's notifications, read and marked read in Postgres. Every query names the person. */
import type { Pool } from 'pg';
import type { NotificationStore } from '#contracts/ports/work/notification-store.ts';
import { page, unreadOf } from './list.ts';

type Deps = { pool: Pool; now: () => Date };

export function postgresNotifications({ pool, now }: Deps): NotificationStore {
  return {
    async list(userId, before, limit) {
      const [shown, unread] = await Promise.all([
        page(pool, userId, before, limit),
        unreadOf(pool, userId),
      ]);
      return { ...shown, unread };
    },
    unread: (userId) => unreadOf(pool, userId),
    async markRead(userId, id) {
      const { rowCount } = await pool.query(
        `update notifications set read_at = coalesce(read_at, $3)
         where user_id = $1 and id = $2::bigint`,
        [userId, id, now()],
      );
      return (rowCount ?? 0) > 0;
    },
    async markAllRead(userId, upTo) {
      await pool.query(
        `update notifications set read_at = $3
         where user_id = $1 and id <= $2::bigint and read_at is null`,
        [userId, upTo, now()],
      );
    },
  };
}
