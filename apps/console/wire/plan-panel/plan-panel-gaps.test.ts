/** The plan panel when the plan has a part missing or a stray mark in it. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RunDetail } from '#contracts/api/console.ts';
import { fakeWire } from '../fake-wire.ts';
import type { AccountsApp } from '../panels/design-panels.ts';
import { toConsoleRuns } from '../runs/runs.ts';
import { detail, stages } from '../runs/sample.ts';
import { unguard } from '../sign-in/guard.ts';
import { installPlanPanel } from './plan-panel.ts';

function bodyFor(over: Partial<RunDetail>): string {
  const { wire } = fakeWire();
  const run = detail(over);
  const app = wire.app as unknown as AccountsApp;
  app.DB.runs = toConsoleRuns([run], run, stages);
  app.panels = {};
  installPlanPanel(app);
  return unguard(app.panels.plan?.({ kind: 'plan' })?.body ?? '');
}

test('a backtick without a partner is shown as it is', () => {
  const body = bodyFor({ plan: { summary: 'Use `a` and `b', steps: [], paths: [] } });
  assert.ok(body.includes('Use <code>a</code> and `b'), body);
});

test('a goal or cause with no words gets no heading', () => {
  const plan = { summary: 'Sum it up', steps: [], paths: [] };
  const body = bodyFor({ plan, background: { goal: '', outOfScope: [], cause: '' } });
  assert.doesNotMatch(body, /Goal|Cause/);
  assert.match(body, /What will change/);
});

test('a list has a heading only when something is in it', () => {
  const headings = /Steps|Files that may change|Out of scope/g;
  const none = { goal: 'Wave', outOfScope: [], cause: 'No wave' };
  const empty = { summary: 'Sum it up', steps: [], paths: [] };
  assert.equal(bodyFor({ plan: empty, background: none }).match(headings), null);
  const plan = { summary: 'Sum it up', steps: ['Write it'], paths: ['greet.mjs'] };
  const body = bodyFor({ plan, background: { ...none, outOfScope: ['Bowing'] } });
  assert.deepEqual(body.match(headings), ['Steps', 'Files that may change', 'Out of scope']);
});
