/** The top line, the machine cost and the two cost tables. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STAGE_OF as SERVER_STAGE_OF } from '#features/runs/view/stages.ts';
import { STAGE_OF } from '../views/names.ts';
import { shown, spent, usage } from './fixtures.ts';

test('the top line shows solved, success rate, cost per solved ticket and total cost', () => {
  const html = shown();
  for (const figure of ['>3<', 'of 4 started', '75%', '$1.50', '$2.50', '12,345 in', '678 out'])
    assert.ok(html.includes(figure), figure);
  assert.ok(html.includes('$40.00 a month'));
});

test('an unknown number reads as not known, never as zero', () => {
  const nothing = { successRate: null, microsPerSolved: null, machineMicrosPerMonth: null };
  const html = shown({ view: usage({ ...nothing, solved: 0 }) });
  assert.equal(html.match(/<b>Not known yet<\/b>/g)?.length, 2);
  assert.ok(html.includes('Not set. Add MACHINE_COST_USD_PER_MONTH to factory.env.'));
  assert.doesNotMatch(html, /NaN|Infinity|null|undefined|0%|\$0\.00/);
});

test('steps carry the console’s names, rows of one step are added, and none is outside a run', () => {
  const rows = [
    { ...spent(), stage: 'received' as const },
    { ...spent(), stage: 'screened' as const },
    { ...spent({ micros: 100 }), stage: null },
    { ...spent({ micros: 200 }), stage: 'plan-talk' as const },
  ];
  const html = shown({ view: usage({ stages: rows, runs: [] }) });
  assert.equal(html.match(/<td>intake<\/td>/g)?.length, 1);
  assert.ok(html.includes('<td>intake</td><td class="num">$5.00</td><td class="num">24,690</td>'));
  assert.ok(html.includes('<td>Outside a run</td>'));
  assert.ok(html.includes('<td>plan</td>'));
});

test('the step names follow the same table as the server', () => {
  assert.deepEqual(STAGE_OF, SERVER_STAGE_OF);
});

test('a period with nothing in it says so', () => {
  const html = shown({ view: usage({ models: [], stages: [], runs: [] }) });
  assert.equal(html.match(/No Gemini calls in this period\./g)?.length, 2);
  assert.ok(html.includes('No runs started in this period.'));
});
