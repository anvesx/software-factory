/** Tells a batch that is sent again from another batch that uses the same id. */
import { BadRequest } from '#contracts/api/http.ts';
import type { EvidenceLog, NewRecord } from '#contracts/handoff/evidence-log.ts';

type Remark = { section: string; quote: string; text: string };
/** What a person sends in one batch, as it is stored. */
export type Batch = { id: string; author: string; written: NewRecord[]; text: string };

/** True when this very batch is stored. An id that holds other words is refused. */
export async function isRepeat(evidence: EvidenceLog, batch: Batch): Promise<boolean> {
  const ofBatch = (record: { batchId?: string }) => record.batchId === batch.id;
  const comments = (await evidence.all('plan-comment')).filter(ofBatch);
  const [chat] = (await evidence.all('plan-chat')).filter(ofBatch);
  if (!chat) return false;
  const sent = batch.written.map(({ body }) => body as Remark);
  if (words(batch.author, batch.text, sent) !== words(chat.author, chat.text, comments)) {
    throw new BadRequest('This batch was already sent with other words. Send it as a new one.');
  }
  return true;
}

function words(author: string | null, text: string, remarks: Remark[]): string {
  const said = remarks.map((remark) => [remark.section, remark.quote, remark.text]);
  return JSON.stringify([author, text, said]);
}
