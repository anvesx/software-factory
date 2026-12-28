/** Does what a chat message asks of its run, then keeps the message. A repeat does neither again. */
import type { Me } from '#contracts/api/console.ts';
import { BadRequest, NotAllowed, NotFound } from '#contracts/api/http.ts';
import type { NewMessage } from '#contracts/api/workspace/chat.ts';
import type { ThreadSummary } from '#contracts/api/workspace/threads.ts';
import type { Run } from '#contracts/handoff/run.ts';
import type { Folders } from '#contracts/ports/work/folders.ts';
import type { MessageStore } from '#contracts/ports/work/message-store.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';
import type { Allows } from './composer-state.ts';
import { composer } from './composer-state.ts';
import { takingTurns } from './in-turn.ts';
import { nameThread } from './name-thread.ts';
import { act, message } from './send-action.ts';
import { checkedText, messageIn } from './send-input.ts';

export type SteerNote = { text: string; author: string; id: string; at: Date };
export type SendDeps = {
  folders: Folders;
  messages: MessageStore;
  store: RunStore;
  customerId: string;
  newId(): string;
  now(): Date;
  allows: Allows;
  rejectsSecret(text: string): boolean;
  steer(run: Run, note: SteerNote): Promise<void>;
  answer(run: Run, text: string, author: string): Promise<void>;
  question(runId: string, hash: string | undefined, text: string, author: string): Promise<void>;
};

const inTurn = takingTurns();

export async function send(deps: SendDeps, me: Me, threadId: string, body: unknown) {
  const value = messageIn(body);
  const thread = await ownThread(deps, me, threadId);
  return inTurn(thread.id, async () => {
    const sent = await deps.messages.find(deps.customerId, thread.id, value.clientId);
    return sent ?? sendNew(deps, me, thread, value);
  });
}

async function ownThread(deps: SendDeps, me: Me, threadId: string) {
  const thread = await deps.folders.thread(
    { customerId: deps.customerId, ownerId: me.id },
    threadId,
  );
  if (!thread) throw new NotFound('There is no such thread.');
  return thread;
}

/** Acts first: a message whose action failed must not be kept, or sending it again would do nothing. */
async function sendNew(deps: SendDeps, me: Me, thread: ThreadSummary, value: NewMessage) {
  const run = thread.runId ? await deps.store.get(thread.runId) : null;
  checkState(deps, me, run, value);
  const text = checkedText(value.text, deps.rejectsSecret);
  await checkRate(deps, me, thread.id);
  const id = deps.newId();
  const draft = message({ deps, me, threadId: thread.id, value, text, id });
  await act({ deps, run, value, text, author: me.email, id });
  const kept = await deps.messages.add(draft);
  await nameThread(deps, me, thread, text);
  return kept;
}

function checkState(deps: SendDeps, me: Me, run: Run | null, value: NewMessage): void {
  const state = composer(run, me, null, deps.allows);
  if (!state.can) throw new NotAllowed(state.reason ?? 'Not allowed.');
  if (value.mode !== state.mode) {
    throw new BadRequest('The run moved on, look again.');
  }
}

async function checkRate(deps: SendDeps, me: Me, threadId: string): Promise<void> {
  const since = new Date(deps.now().getTime() - 60_000);
  const count = await deps.messages.countSince(deps.customerId, threadId, me.email, since);
  if (count >= 20) throw new BadRequest('Wait a minute before sending more messages.');
}
