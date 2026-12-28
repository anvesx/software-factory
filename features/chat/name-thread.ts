/** Names a new thread after its first message, so the list does not fill with look-alikes. */
import type { Me } from '#contracts/api/console.ts';
import type { ThreadSummary } from '#contracts/api/workspace/threads.ts';
import { UNNAMED_THREAD } from '#contracts/api/workspace/threads.ts';
import type { SendDeps } from './send.ts';

/** Counted in code points, so the cut never splits a character in two. */
const LONGEST = 48;

export async function nameThread(deps: SendDeps, me: Me, thread: ThreadSummary, text: string) {
  if (thread.title !== UNNAMED_THREAD) return;
  const title = Array.from(text.replace(/\s+/g, ' ').trim()).slice(0, LONGEST).join('').trim();
  if (!title) return;
  await deps.folders.change({ customerId: deps.customerId, ownerId: me.id }, thread.id, { title });
}
