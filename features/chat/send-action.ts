/** Builds a stored message and delegates its one permitted run action. */

import type { Me } from '#contracts/api/console.ts';
import type { NewMessage } from '#contracts/api/workspace/chat.ts';
import type { Run } from '#contracts/handoff/run.ts';
import type { MessageDraft } from '#contracts/ports/work/message-store.ts';
import type { SendDeps } from './send.ts';

type MessageInput = {
  deps: SendDeps;
  me: Me;
  threadId: string;
  value: NewMessage;
  text: string;
  id: string;
};
export type ActionInput = Omit<MessageInput, 'me' | 'threadId'> & {
  run: Run | null;
  author: string;
};

export function message({ deps, me, threadId, value, text, id }: MessageInput): MessageDraft {
  return {
    id,
    customerId: deps.customerId,
    threadId,
    clientId: value.clientId,
    from: 'person',
    author: me.email,
    text,
    about: null,
    sentAs: value.mode,
    at: deps.now().toISOString(),
  };
}

export async function act({ deps, run, value, text, author, id }: ActionInput): Promise<void> {
  if (!run || value.mode === 'saved') return;
  if (value.mode === 'steer') return deps.steer(run, { text, author, id, at: deps.now() });
  if (value.mode === 'answer') return deps.answer(run, text, author);
  return deps.question(run.id, value.planHash, text, author);
}
