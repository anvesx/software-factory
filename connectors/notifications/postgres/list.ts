/** One page of a person's notifications, and how many are unread. */
import type { Pool } from 'pg';
import type {
  NotificationKind,
  NotificationsView,
} from '#contracts/api/workspace/notifications.ts';

type Row = {
  id: string;
  run_id: string;
  ticket_id: string;
  kind: NotificationKind;
  at: Date;
  read: boolean;
};

const MOST_COUNTED = 1000;

export async function page(
  pool: Pool,
  userId: string,
  before: string | null,
  limit: number,
): Promise<Omit<NotificationsView, 'unread'>> {
  const { rows } = await pool.query<Row>(
    `select n.id::text, n.run_id, r.ticket_id, n.kind, n.at, n.read_at is not null as read
     from notifications n join runs r on r.id = n.run_id
     where n.user_id = $1 and ($2::bigint is null or n.id < $2::bigint)
     order by n.id desc limit $3`,
    [userId, before, limit + 1],
  );
  const items = rows.slice(0, limit).map(toView);
  return { items, nextBefore: rows.length > limit ? (items.at(-1)?.id ?? null) : null };
}

function toView(row: Row) {
  const { id, run_id: runId, ticket_id: ticketId, kind, read } = row;
  return { id, runId, ticketId, kind, at: row.at.toISOString(), read };
}

export async function unreadOf(pool: Pool, userId: string): Promise<number> {
  const { rows } = await pool.query<{ count: number }>(
    `select count(*)::int as count from
       (select 1 from notifications where user_id = $1 and read_at is null limit ${MOST_COUNTED}) s`,
    [userId],
  );
  return rows[0]?.count ?? 0;
}
