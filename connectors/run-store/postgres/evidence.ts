/** One run's evidence log. Records are only inserted, and their number gives their order. */
import type { Pool } from 'pg';
import type { EvidenceKind, EvidenceLog, EvidenceMap } from '#contracts/handoff/evidence.ts';
import type { Run } from '#contracts/handoff/run.ts';
import { addOnce } from './evidence-once.ts';

export function evidenceLog(pool: Pool, run: Run): EvidenceLog {
  const all = async <K extends EvidenceKind>(kind: K): Promise<EvidenceMap[K][]> => {
    const { rows } = await pool.query<{ body: EvidenceMap[K] }>(
      `select body from evidence
       where run_id = $1 and customer_id = $2 and kind = $3 order by number`,
      [run.id, run.customerId, kind],
    );
    return rows.map((row) => row.body);
  };

  return {
    all,
    async add(kind, body) {
      // Turned into text here: the driver would send a list as a Postgres array, not as JSON.
      await pool.query(
        'insert into evidence (run_id, customer_id, kind, body) values ($1, $2, $3, $4)',
        [run.id, run.customerId, kind, JSON.stringify(body)],
      );
    },
    addOnce: (key, records) => addOnce(pool, run, key, records),
    async latest(kind) {
      return (await all(kind)).at(-1) ?? null;
    },
  };
}
