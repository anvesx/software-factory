/** The checks and records of one batch, built with the remarks feature's own rules and caught before they are stored. */
import { BadRequest } from '#contracts/api/http.ts';
import type { PlanSendRequest } from '#contracts/api/workspace/plan-send.ts';
import type { EvidenceLog, NewRecord } from '#contracts/handoff/evidence-log.ts';
import type { Run } from '#contracts/handoff/run.ts';

export type Plan = { run: Run; evidence: EvidenceLog; hash: string; open: boolean };
type Fields = Record<string, unknown>;
/** A sent batch as the chat shows it. The batch id makes a repeat harmless. */
export type Posted = {
  run: Run;
  author: { id: string; email: string };
  batchId: string;
  text: string;
  about: string;
};
/** The plan-talk feature's functions, handed in by the service that wires both features. */
export type Remarks = {
  findPlan(id: string | undefined): Promise<Plan>;
  addComment(plan: Plan, author: string, id: string, fields: Fields): Promise<void>;
  addQuestion(plan: Plan, author: string, fields: Fields): Promise<void>;
  newId(): string;
  /** Shows the batch in the sender's thread for this run. */
  post(said: Posted): Promise<void>;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_COMMENTS = 20;

export function shape(body: unknown): PlanSendRequest {
  const fields = typeof body === 'object' && body !== null ? (body as Fields) : {};
  const { planHash, batchId, comments, note } = fields;
  if (typeof batchId !== 'string' || !UUID.test(batchId)) throw new BadRequest('Send again.');
  if (!Array.isArray(comments) || comments.length < 1 || comments.length > MAX_COMMENTS) {
    throw new BadRequest('Send between 1 and 20 comments.');
  }
  return {
    planHash: String(planHash),
    batchId,
    comments,
    note: typeof note === 'string' ? note : '',
  };
}

/** Runs `write` against a copy of the plan whose log only collects what is added. */
export async function caught(plan: Plan, write: (copy: Plan) => Promise<void>) {
  const records: NewRecord[] = [];
  const { evidence } = plan;
  const collector: EvidenceLog = {
    all: (kind) => evidence.all(kind),
    latest: (kind) => evidence.latest(kind),
    addOnce: (key, batch) => evidence.addOnce(key, batch),
    add: async (kind, body) => {
      records.push({ kind, body } as NewRecord);
    },
  };
  await write({ ...plan, evidence: collector });
  return records;
}

export function chatText(note: string, count: number): string {
  const noun = count === 1 ? 'comment' : 'comments';
  return note.trim() || `I left ${count} ${noun} on the plan. What should change?`;
}

export function tagged(records: NewRecord[], batchId: string): NewRecord[] {
  return records.map(({ kind, body }) => ({ kind, body: { ...body, batchId } }) as NewRecord);
}

export function postedText(chat: string, comments: PlanSendRequest['comments']): string {
  const listed = comments.map(({ quote, text }) => `On “${quote}”:\n${text}`);
  return [chat, ...listed].join('\n\n');
}
