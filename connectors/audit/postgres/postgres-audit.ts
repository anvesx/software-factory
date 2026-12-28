/** The audit log read from Postgres: run events, people changes and factory switches, newest first. */
import type { Pool } from 'pg';
import type { AuditEntry, AuditKind } from '#contracts/api/admin.ts';
import type { AuditLog } from '#contracts/ports/accounts/audit-log.ts';

type Row = { at: Date; who: string; kind: AuditKind; target: string; did: string; note: string };

export function postgresAudit({ pool }: { pool: Pool }): AuditLog {
  return {
    async page(customerId, { limit, offset }) {
      const [page, count] = await Promise.all([
        pool.query<Row>(PAGE, [customerId, limit, offset]),
        pool.query<{ total: number }>(COUNT, [customerId]),
      ]);
      return { entries: page.rows.map(entryOf), total: count.rows[0]?.total ?? 0 };
    },
  };
}

function entryOf(row: Row): AuditEntry {
  return {
    at: row.at.toISOString(),
    who: row.who,
    kind: row.kind,
    did: row.did,
    on: row.target,
    why: row.note,
  };
}

const ENTRIES = `with entries as (
  select e.at, e.actor as who, 'run' as kind, e.run_id as target,
    coalesce(e.from_state, 'new') || ' to ' || e.to_state as did, e.note, e.version::bigint as seq
  from run_events e where e.customer_id = $1
  union all
  select c.at, c.by_whom, 'person', u.email, 'changed a person', c.note, c.number
  from user_changes c join users u on u.id = c.user_id
  union all
  select s.at, s.by_whom, 'factory', 'factory',
    case when s.stopped then 'stopped the factory' else 'started the factory' end, s.note, s.number
  from factory_switches s
)`;

const PAGE = `${ENTRIES} select at, who, kind, target, did, note from entries
  order by at desc, kind, target, seq desc limit $2 offset $3`;

const COUNT = `${ENTRIES} select count(*)::int as total from entries`;
