// Shows that the run that changed last is the first one people see.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RunSummary } from '#contracts/api/console.ts';
import { sampleRun } from '#packages/test-kit/samples.ts';
import { person, setup } from '../start/setup.ts';

test('the list starts with the run that changed last', async () => {
  const app = setup();
  const changed = (id: string, day: number) =>
    sampleRun({ id, updatedAt: `2026-01-0${day}T09:00:00.000Z` });
  app.store.list = async () => [
    changed('aaa', 2),
    changed('bbb', 1),
    changed('ccc', 3),
    changed('ddd', 3),
  ];
  const runs = await app.call<RunSummary[]>('GET /api/runs', person('viewer'));
  assert.deepEqual(
    runs.map((run) => run.id),
    ['ddd', 'ccc', 'aaa', 'bbb'],
  );
});
