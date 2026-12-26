/** The merge panel heads its check list with how many checks passed. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RunDetail } from '#contracts/api/console.ts';
import { mergeGate } from './merge-gate.ts';
import { stateWith } from './sample-run.ts';

function panel(checks: RunDetail['checks']): string {
  const state = stateWith({ waitingFor: 'merge-approval', patchId: 'p1', checks });
  const run = state.selected;
  assert.ok(run);
  return mergeGate(state, run);
}

const three: RunDetail['checks'] = [
  { name: 'types', passed: true, detail: 'clean' },
  { name: 'lint', passed: false, detail: 'two problems' },
  { name: 'tests', passed: true, detail: '12 passed' },
];

test('three checks with one failed give the heading Checks · 2 of 3 passed', () => {
  const html = panel(three);
  assert.ok(html.includes('<div class="lab">Checks · 2 of 3 passed</div>'), html);
});

test('no checks give the heading Checks · 0 of 0 passed', () => {
  const html = panel([]);
  assert.ok(html.includes('<div class="lab">Checks · 0 of 0 passed</div>'), html);
});

test('all checks passed give the heading Checks · 2 of 2 passed', () => {
  const html = panel([
    { name: 'types', passed: true, detail: 'clean' },
    { name: 'tests', passed: true, detail: 'green' },
  ]);
  assert.ok(html.includes('<div class="lab">Checks · 2 of 2 passed</div>'), html);
});

test('the merge panel still lists every check as passed or failed', () => {
  const html = panel(three);
  assert.ok(html.includes('types passed: clean'));
  assert.ok(html.includes('lint failed: two problems'));
  assert.ok(html.includes('tests passed: 12 passed'));
  assert.ok(html.includes('<div class="lab">Findings</div>'));
});
