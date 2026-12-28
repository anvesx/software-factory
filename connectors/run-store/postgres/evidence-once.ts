/** Stores a batch of records, all or none, once per key. One lock per run holds two callers apart. */
import type { Pool, PoolClient } from 'pg';
import type { NewRecord } from '#contracts/handoff/evidence-log.ts';
import type { Run } from '#contracts/handoff/run.ts';
import { transaction } from '#packages/database/transaction.ts';

export function addOnce(pool: Pool, run: Run, key: string, records: NewRecord[]): Promise<boolean> {
  return transaction(pool, async (client) => {
    await client.query('select pg_advisory_xact_lock(hashtext($1))', [run.id]);
    if (await isStored(client, run, key)) return false;
    for (const { kind, body } of records) await insert(client, run, kind, body);
    return true;
  });
}

async function isStored(client: PoolClient, run: Run, key: string): Promise<boolean> {
  const { rowCount } = await client.query(
    `select 1 from evidence
     where run_id = $1 and customer_id = $2 and body->>'batchId' = $3 limit 1`,
    [run.id, run.customerId, key],
  );
  return (rowCount ?? 0) > 0;
}

function insert(client: PoolClient, run: Run, kind: string, body: unknown) {
  return client.query(
    'insert into evidence (run_id, customer_id, kind, body) values ($1, $2, $3, $4)',
    [run.id, run.customerId, kind, JSON.stringify(body)],
  );
}
