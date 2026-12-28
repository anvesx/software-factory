/** Writes into an owner's thread what happened outside the composer. */
import type { Run } from '#contracts/handoff/run.ts';
import type { Posted } from '#features/plan-send/batch.ts';
import { newSecret } from '../server/stores.ts';
import type { Parts } from '../worlds/parts.ts';

/** Puts the agent's answer about a plan into the owner's thread for that run. */
export function mirrorAnswer({ stores, customerId, now }: Parts) {
  return async (run: Run, { answer: text, planHash }: { answer: string; planHash: string }) => {
    if (!run.ownerId) return;
    const thread = await stores.folders.forRun({ customerId, ownerId: run.ownerId }, run.id);
    if (!thread) return;
    await stores.messages.add({
      ...{ id: newSecret(), customerId, threadId: thread.id, clientId: newSecret() },
      ...{ from: 'agent', author: null, text, about: planHash, sentAs: null },
      at: now().toISOString(),
    });
  };
}

/** Shows a sent batch of plan comments in the sender's own thread for that run. */
export function postBatch({ stores, customerId, now }: Parts) {
  return async ({ run, author, batchId, text, about }: Posted) => {
    const thread = await stores.folders.forRun({ customerId, ownerId: author.id }, run.id);
    if (!thread) return;
    await stores.messages.add({
      ...{ id: newSecret(), customerId, threadId: thread.id, clientId: batchId },
      ...{ from: 'person', author: author.email, text, about, sentAs: 'question' },
      at: now().toISOString(),
    });
  };
}
