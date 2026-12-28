/** Reads messages back: one by its client id, a page, or how many a person sent lately. */
import type { Pool } from 'pg';
import type { ChatMessage } from '#contracts/api/workspace/chat.ts';
import type { Row } from './row.ts';
import { COLUMNS, shown } from './row.ts';

// Above every `seq` a thread can reach.
const LAST_SEQ = Number.MAX_SAFE_INTEGER;

export async function find(pool: Pool, customerId: string, threadId: string, clientId: string) {
  const { rows } = await pool.query<Row>(
    `select ${COLUMNS} from messages where customer_id=$1 and thread_id=$2 and client_id=$3`,
    [customerId, threadId, clientId],
  );
  return rows[0] ? shown(rows[0]) : null;
}

export async function latest(
  pool: Pool,
  customerId: string,
  threadId: string,
  page: { after?: number; before?: number; limit: number },
): Promise<ChatMessage[]> {
  const op = page.after === undefined ? '<' : '>';
  const mark = page.after ?? page.before ?? LAST_SEQ;
  const { rows } = await pool.query<Row>(
    `select ${COLUMNS} from messages where customer_id=$1 and thread_id=$2 and seq ${op} $3 order by seq ${page.after === undefined ? 'desc' : 'asc'} limit $4`,
    [customerId, threadId, mark, page.limit],
  );
  return rows.map(shown).reverse();
}

export async function count(
  pool: Pool,
  {
    customerId,
    threadId,
    author,
    since,
  }: { customerId: string; threadId: string; author: string; since: Date },
): Promise<number> {
  const { rows } = await pool.query<{ count: string }>(
    'select count(*)::text as count from messages where customer_id=$1 and thread_id=$2 and author=$3 and sender=$4 and at >= $5',
    [customerId, threadId, author, 'person', since],
  );
  return Number(rows[0]?.count ?? 0);
}
