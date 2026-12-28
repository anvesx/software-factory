/** A stored message as Postgres returns it, and as the store hands it out. */
import type { ChatMessage } from '#contracts/api/workspace/chat.ts';

export type Row = ChatMessage & { at: Date };
export const COLUMNS = `id,seq,sender as "from",author,text,about,at,sent_as as "sentAs"`;

export function shown(row: Row): ChatMessage {
  // `seq` is a bigint, which the driver returns as a string.
  return { ...row, seq: Number(row.seq), at: row.at.toISOString() };
}
