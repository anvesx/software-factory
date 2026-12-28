/** Fills a test database with people, runs and notifications. */
import type { Pool } from 'pg';
import type { NotificationKind } from '#contracts/api/workspace/notifications.ts';

export const NOON = new Date('2026-03-01T12:00:00Z');

export async function addUser(pool: Pool, email: string): Promise<string> {
  const { rows } = await pool.query<{ id: string }>(
    "insert into users (email, role) values ($1, 'approver') returning id",
    [email],
  );
  return rows[0]?.id ?? '';
}

export async function addRun(pool: Pool, id: string, ticketId = `T-${id}`) {
  await pool.query(
    `insert into runs (id, customer_id, ticket_id, repo, state, version, attempt,
       factory_version, updated_at, parent_branch)
     values ($1, 'devx', $2, 'acme/shop', 'building', 1, 1, 'v1', $3, 'main')`,
    [id, ticketId, NOON],
  );
}

/** Returns the new row's id. */
export async function addNotice(
  pool: Pool,
  who: { userId: string; runId: string; version: number },
  kind: NotificationKind = 'question',
): Promise<string> {
  const { rows } = await pool.query<{ id: string }>(
    `insert into notifications (user_id, run_id, version, kind, at)
     values ($1, $2, $3, $4, $5) returning id::text`,
    [who.userId, who.runId, who.version, kind, NOON],
  );
  return rows[0]?.id ?? '';
}
