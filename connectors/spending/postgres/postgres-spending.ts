/** Keeps what Gemini calls cost in Postgres, and refuses a call that could pass the daily limit. */
import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient } from 'pg';
import type { Spending } from '#contracts/ports/guards/spending.ts';
import { DailyLimitReached } from '#contracts/ports/guards/spending.ts';
import { transaction } from '#packages/database/transaction.ts';

/** One lock for all calls, so that two calls at the same moment cannot both take the last dollar. */
const SPENDING_LOCK = 93;
const DAY = 24 * 60 * 60 * 1000;

export function postgresSpending(settings: {
  pool: Pool;
  now: () => Date;
  dailyLimitMicros: number;
}): Spending {
  const { pool, now, dailyLimitMicros } = settings;
  return {
    reserve: (call) =>
      transaction(pool, async (client) => {
        await client.query('select pg_advisory_xact_lock($1)', [SPENDING_LOCK]);
        // The clock is read after the wait, so a call never lands on a day that is already over.
        const at = now();
        const used = await usedOnDayOf(client, at);
        if (used + call.micros > dailyLimitMicros) {
          throw new DailyLimitReached(dailyLimitMicros, used, call.micros);
        }
        const id = randomUUID();
        await client.query(
          'insert into gemini_calls (id, at, model, micros) values ($1, $2, $3, $4)',
          [id, at, call.model, call.micros],
        );
        return id;
      }),
    settle: async (id, micros) => {
      await pool.query(
        'update gemini_calls set micros = $2, settled = true where id = $1 and not settled',
        [id, micros],
      );
    },
  };
}

async function usedOnDayOf(client: PoolClient, at: Date): Promise<number> {
  const start = new Date(Math.floor(at.getTime() / DAY) * DAY);
  const end = new Date(start.getTime() + DAY);
  const { rows } = await client.query<{ used: string }>(
    'select coalesce(sum(micros), 0) as used from gemini_calls where at >= $1 and at < $2',
    [start, end],
  );
  return Number(rows[0]?.used);
}
