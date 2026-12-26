import assert from 'node:assert/strict';
import { test } from 'node:test';
import { run, state } from './fixtures.ts';
import { makeRunsView } from './runs-view.ts';

const view = makeRunsView(() => new Date('2026-01-01T10:05:00Z'));

test('attempt 1 shows no try number', () => {
  const html = view(state({ runs: [run({ attempt: 1 })] }));
  assert.ok(!html.includes('try '), 'no try text');
  assert.ok(
    html.includes('<small>FAC-1 · Build · 5 min ago</small>'),
    'facts line without stray dots',
  );
});
