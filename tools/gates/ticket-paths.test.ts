import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkTicketPaths } from './ticket-paths.ts';

test('a change outside the ticket paths is refused, including look-alike folders', () => {
  const changed = ['steps/06-plan/a.ts', 'steps/06-planner/b.ts'];
  const report = checkTicketPaths(changed, ['steps/06-plan']);
  assert.deepEqual(report.problems, ['steps/06-planner/b.ts is outside the ticket']);
});
