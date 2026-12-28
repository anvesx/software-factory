/** Sync counts only the threads that this call made. */
import assert from 'node:assert/strict';
import test from 'node:test';
import type { ThreadDraft } from '#contracts/ports/work/folders.ts';
import { sampleRun } from '#packages/test-kit/samples.ts';
import { syncRoute } from '../routes-sync.ts';
import type { ThreadsDeps } from '../routes-types.ts';

test('a thread that another call made first is not counted', async () => {
  assert.deepEqual(await sync((draft) => ({ id: draft.id })), { added: 1, more: false });
  assert.deepEqual(await sync(() => ({ id: 'made-elsewhere' })), { added: 0, more: false });
});

test('a run nobody owns is filed only for a person who may approve plans', async () => {
  const add = (draft: ThreadDraft) => ({ id: draft.id });
  assert.deepEqual(await sync(add, { ownerId: null, approves: true }), { added: 1, more: false });
  assert.deepEqual(await sync(add, { ownerId: null }), { added: 0, more: false });
  assert.deepEqual(await sync(add, { ownerId: 'other', approves: true }), {
    added: 0,
    more: false,
  });
});

async function sync(
  add: (draft: ThreadDraft) => { id: string },
  { ownerId = 'me' as string | null, approves = false } = {},
) {
  let ids = 0;
  const deps = {
    customerId: 'devx',
    newId: () => `id${++ids}`,
    now: () => new Date(0),
    titleOf: async () => 'Title',
    repoLabel: (repo: string) => repo,
    allows: () => approves,
    store: { list: async () => [{ ...sampleRun(), ownerId, updatedAt: '' }] },
    folders: {
      forRun: async () => null,
      repoFolder: async () => ({ id: 'f' }),
      add: async (_: unknown, draft: ThreadDraft) => add(draft),
    },
  } as unknown as ThreadsDeps;
  const request = { me: { id: 'me' } as never, params: {}, query: {}, body: {} };
  return syncRoute(deps).handle(request);
}
