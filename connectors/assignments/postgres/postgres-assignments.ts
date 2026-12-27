/** Remembers in Postgres which cards each person was assigned, and what became of each one. */
import type { Pool, PoolClient } from 'pg';
import type { AssignedCard, Assignments } from '#contracts/ports/work/assignments.ts';
import { transaction } from '#packages/database/transaction.ts';
import type { AssignmentRow } from './rows.ts';
import { toAssignment } from './rows.ts';

// A card that stays assigned keeps its outcome. A new or re-assigned card starts afresh.
const SAVE_CARD = `
  insert into assignments (user_id, ticket_id, title, assigned, outcome, at)
  values ($1, $2, $3, true, $4, $5)
  on conflict (user_id, ticket_id) do update set
    title = excluded.title,
    assigned = true,
    outcome = case when assignments.assigned then assignments.outcome else excluded.outcome end,
    run_id = case when assignments.assigned then assignments.run_id end,
    reason = case when assignments.assigned then assignments.reason end,
    at = case when assignments.assigned then assignments.at else excluded.at end`;

type Options = { pool: Pool; now: () => Date };

export function postgresAssignments({ pool, now }: Options): Assignments {
  return {
    sync: (userId, cards) => transaction(pool, (client) => sync(client, userId, cards, now())),
    async started(userId, ticketId, runId) {
      await pool.query(
        "update assignments set outcome = 'started', run_id = $3 where user_id = $1 and ticket_id = $2",
        [userId, ticketId, runId],
      );
    },
    async refused(userId, ticketId, reason) {
      await pool.query(
        "update assignments set outcome = 'refused', reason = $3 where user_id = $1 and ticket_id = $2",
        [userId, ticketId, reason],
      );
    },
    async list(userId) {
      const found = await pool.query<AssignmentRow>(
        'select * from assignments where user_id = $1 order by ticket_id',
        [userId],
      );
      return found.rows.map(toAssignment);
    },
    forget: (userId) =>
      transaction(pool, async (client) => {
        await client.query('delete from assignments where user_id = $1', [userId]);
        await client.query('delete from watched_boards where user_id = $1', [userId]);
      }),
  };
}

async function sync(client: PoolClient, userId: string, cards: readonly AssignedCard[], at: Date) {
  // Two looks at the same board must take turns, or both would start the same card.
  await client.query('select id from users where id = $1 for update', [userId]);
  const isFirstLook = await startWatching(client, userId);

  const stillAssigned = cards.map((card) => card.ticketId);
  await client.query(
    'update assignments set assigned = false where user_id = $1 and ticket_id <> all($2)',
    [userId, stillAssigned],
  );
  // Cards already assigned before the board was connected are only noted, never started.
  const outcome = isFirstLook ? 'seen' : 'pending';
  for (const card of cards)
    await client.query(SAVE_CARD, [userId, card.ticketId, card.title, outcome, at]);

  const pending = await client.query<AssignmentRow>(
    "select * from assignments where user_id = $1 and assigned and outcome = 'pending' order by ticket_id",
    [userId],
  );
  return pending.rows.map(toAssignment);
}

async function startWatching(client: PoolClient, userId: string): Promise<boolean> {
  const added = await client.query(
    'insert into watched_boards (user_id) values ($1) on conflict do nothing',
    [userId],
  );
  return added.rowCount === 1;
}
