/** Builds a thread response without exposing another person's run. */

import type { Me } from '#contracts/api/console.ts';
import { NotFound } from '#contracts/api/http.ts';
import type { ThreadMessages } from '#contracts/api/workspace/chat.ts';
import type { Run } from '#contracts/handoff/run.ts';
import type { OwnerScope } from '#contracts/ports/work/folders.ts';
import { composer } from './composer-state.ts';
import type { ChatDeps, Remarks } from './routes.ts';

export async function timeline(
  deps: ChatDeps,
  me: Me,
  id: string,
  page: { after?: number; before?: number },
): Promise<ThreadMessages> {
  const thread = await ownThread(deps, me, id);
  const run = thread.runId ? await deps.store.get(thread.runId) : null;
  const messages = await deps.messages.latest(deps.customerId, id, { ...page, limit: 50 });
  const context = run ? await contextOf(deps, run) : null;
  return await response({ deps, me, run, messages, context, after: page.after });
}

async function ownThread(deps: ChatDeps, me: Me, id: string) {
  const scope: OwnerScope = { customerId: deps.customerId, ownerId: me.id };
  const thread = await deps.folders.thread(scope, id);
  if (!thread) throw new NotFound('There is no such thread.');
  return thread;
}

async function contextOf(
  deps: ChatDeps,
  run: NonNullable<Awaited<ReturnType<ChatDeps['store']['get']>>>,
) {
  const evidence = deps.store.evidence(run);
  const hash = await deps.planHash(evidence);
  const read = await evidence.all('steer-read');
  const remarks = hash
    ? await deps.remarksOn({ run, evidence, hash, open: run.waitingFor === 'plan-approval' })
    : null;
  return { hash, readIds: read.flatMap((record) => record.ids), remarks };
}

async function response({
  deps,
  me,
  run,
  messages,
  context,
  after,
}: {
  deps: ChatDeps;
  me: Me;
  run: NonNullable<Awaited<ReturnType<ChatDeps['store']['get']>>> | null;
  messages: ThreadMessages['messages'];
  context: { hash: string | null; readIds: string[]; remarks: Remarks | null } | null;
  after: number | undefined;
}): Promise<ThreadMessages> {
  const remarks = context?.remarks;
  return {
    messages,
    readIds: context?.readIds ?? [],
    older: after === undefined && messages.length === 50,
    asking: await asking(deps, run),
    answering: remarks?.answering ?? false,
    composer: composer(run, me, context?.hash ?? null, deps.allows),
  };
}

/** While a run needs input, the note of its newest event holds one question per line. */
async function asking(deps: ChatDeps, run: Run | null): Promise<string[]> {
  if (run?.state !== 'needs-input') return [];
  const note = (await deps.store.events(run.id)).at(-1)?.note ?? '';
  return note.split('\n').filter((line) => line.trim() !== '');
}
