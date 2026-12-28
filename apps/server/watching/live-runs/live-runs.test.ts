/** A repo stays in use while a run is on it, also after it was renamed on GitHub. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Run } from '#contracts/handoff/run.ts';
import { MemoryRunStore } from '#packages/test-kit/memory-store.ts';
import { sampleRun } from '#packages/test-kit/samples.ts';
import { liveRunsOf } from './live-runs.ts';

const link = { installationId: 1, owner: 'acme', parentBranch: 'main' };
const repos = [
  { ...link, repositoryId: 1, repo: 'new-name' },
  { ...link, repositoryId: 2, repo: 'till' },
];

async function withRun(changes: Partial<Run>) {
  const store = new MemoryRunStore();
  await store.create(sampleRun({ ownerId: 'ana', ...changes }));
  const connections = { of: async (userId: string) => ({ userId, pulse: null, repos }) };
  return liveRunsOf({ store, stores: { connections }, customerId: 'devx' });
}

test('a run is found by the repo number, not by the name it started with', async () => {
  const live = await withRun({ repo: 'acme/old-name', repositoryId: 1 });
  assert.equal(await live('ana', 'acme/new-name'), true);
  assert.equal(await live('ana', 'acme/till'), false);
  assert.equal(await live('ana'), true);
  assert.equal(await live('ben'), false);
});

test('an old run without a number is found by name, in any letter case', async () => {
  const live = await withRun({ repo: 'Acme/Till', repositoryId: null });
  assert.equal(await live('ana', 'acme/till'), true);
  assert.equal(await live('ana', 'acme/new-name'), false);
});

test('a run that ended uses nothing', async () => {
  const live = await withRun({ repositoryId: 2, state: 'closed' });
  assert.equal(await live('ana', 'acme/till'), false);
  assert.equal(await live('ana'), false);
});
