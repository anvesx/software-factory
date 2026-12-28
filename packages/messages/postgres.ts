/** Postgres message store with per-thread sequence serialization. */
import type { Pool } from 'pg';
import type { ChatMessage } from '#contracts/api/workspace/chat.ts';
import type { MessageDraft, MessageStore } from '#contracts/ports/work/message-store.ts';
import { transaction } from '#packages/database/transaction.ts';
import { count, find, latest } from './read.ts';
import type { Row } from './row.ts';
import { COLUMNS, shown } from './row.ts';

export function postgresMessages(pool: Pool): MessageStore {
  return {
    add: (draft) => add(pool, draft),
    find: (c, t, clientId) => find(pool, c, t, clientId),
    latest: (c, t, p) => latest(pool, c, t, p),
    countSince: (customerId, threadId, author, since) =>
      count(pool, { customerId, threadId, author, since }),
  };
}

async function add(pool: Pool, draft: MessageDraft): Promise<ChatMessage> {
  return transaction(pool, async (client) => {
    await client.query('select pg_advisory_xact_lock(hashtext($1))', [draft.threadId]);
    const existing = await client.query<Row>(
      `select ${COLUMNS} from messages where thread_id=$1 and client_id=$2`,
      [draft.threadId, draft.clientId],
    );
    if (existing.rows[0]) return shown(existing.rows[0]);
    const { rows } = await client.query<Row>(
      `insert into messages (id,customer_id,thread_id,client_id,seq,sender,author,text,about,sent_as,at) select $1,$2,$3,$4,coalesce(max(seq),0)+1,$5,$6,$7,$8,$9,$10 from messages where thread_id=$3 returning ${COLUMNS}`,
      [
        draft.id,
        draft.customerId,
        draft.threadId,
        draft.clientId,
        draft.from,
        draft.author,
        draft.text,
        draft.about,
        draft.sentAs,
        draft.at,
      ],
    );
    if (!rows[0]) throw new Error('Postgres did not return the message');
    return shown(rows[0]);
  });
}
