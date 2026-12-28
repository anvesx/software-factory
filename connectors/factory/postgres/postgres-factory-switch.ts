/** Reads and appends the durable factory emergency switch in Postgres. */
import type { Pool } from 'pg';
import type { FactoryView } from '#contracts/api/factory.ts';
import type { FactorySwitch } from '#contracts/ports/guards/factory-switch.ts';

const RUNNING: FactoryView = { stopped: false, by: null, at: null, note: '' };
type Row = { stopped: boolean; by: string; at: Date; note: string };

export function postgresFactorySwitch({
  pool,
  now,
}: {
  pool: Pool;
  now: () => Date;
}): FactorySwitch {
  return {
    read: async () => viewOf((await pool.query<Row>(NEWEST)).rows[0]),
    async set(stopped, by, note) {
      const current = await this.read();
      if (current.stopped === stopped && current.note === note) return current;
      const { rows } = await pool.query<Row>(INSERT, [stopped, by, now(), note]);
      return viewOf(rows[0]);
    },
  };
}

function viewOf(row: Row | undefined): FactoryView {
  return row
    ? { stopped: row.stopped, by: row.by, at: row.at.toISOString(), note: row.note }
    : RUNNING;
}

const NEWEST =
  'select stopped, by_whom as by, at, note from factory_switches order by number desc limit 1';
const INSERT =
  'insert into factory_switches (stopped, by_whom, at, note) values ($1, $2, $3, $4) returning stopped, by_whom as by, at, note';
