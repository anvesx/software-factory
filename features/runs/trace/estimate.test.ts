/** Stage estimates use a median and do not count a paused interval as work. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sampleRun } from '#packages/test-kit/samples.ts';
import { estimateFor } from './estimate.ts';

const now = () => new Date('2026-01-01T01:00:00.000Z');
const event = (
  runId: string,
  to: 'approved' | 'paused' | 'building' | 'verifying' | 'closed',
  at: string,
) => ({
  runId,
  customerId: 'trace-test',
  version: 1,
  at,
  from: null,
  to,
  actor: 'factory',
  note: '',
});

test('the middle of 60, 120 and 600 seconds is the estimate', async () => {
  const runs = [60, 120, 600].map((_seconds, index) =>
    sampleRun({ id: `closed-${index}`, customerId: 'trace-test', state: 'closed' }),
  );
  const current = sampleRun({ id: 'open', customerId: 'trace-test', state: 'building' });
  const durations = new Map(runs.map((run, index) => [run.id, [60, 120, 600][index] ?? 0]));
  const store = {
    list: async () => runs,
    events: async (id: string) => {
      const seconds = durations.get(id) ?? 20;
      return [
        event(id, 'approved', '2026-01-01T00:00:00.000Z'),
        event(
          id,
          'verifying',
          new Date(Date.parse('2026-01-01T00:00:00.000Z') + seconds * 1000).toISOString(),
        ),
      ];
    },
  };
  const estimate = await estimateFor(
    { store: store as never, customerId: 'trace-test', now },
    current,
    'build',
    'working',
  );
  assert.deepEqual(estimate, { typicalSeconds: 120, spentSeconds: 20, samples: 3 });
});
