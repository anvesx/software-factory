/** The whole plan in the side panel, and the two buttons that open it. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RunDetail } from '#contracts/api/console.ts';
import { fakeWire } from '../fake-wire.ts';
import type { AccountsApp } from '../panels/design-panels.ts';
import { factsOf } from '../runs/facts.ts';
import { toConsoleRuns } from '../runs/runs.ts';
import { detail, stages } from '../runs/sample.ts';
import { unguard } from '../sign-in/guard.ts';
import { honest } from '../words/words.ts';
import { installPlanPanel } from './plan-panel.ts';

const PLANNED: Partial<RunDetail> = {
  plan: {
    summary: 'Sum it up',
    steps: ['Edit `a.ts` & save', 'Then <b>stop</b>'],
    paths: ['a.ts'],
  },
  background: { goal: 'The goal', outOfScope: ['Not this'], cause: 'The cause' },
  tests: [{ path: 'a.test.ts', content: 'if (a < b) go();\n', set: 'visible' }],
};

function page(over: Partial<RunDetail>) {
  const { wire } = fakeWire();
  const run = detail(over);
  const app = wire.app as unknown as AccountsApp;
  app.DB.runs = toConsoleRuns([run], run, stages);
  app.panels = {};
  installPlanPanel(app);
  const facts = factsOf(app.cur(), app.DB.runs);
  return { app, facts, panel: () => app.panels.plan?.({ kind: 'plan' }) };
}
const CARD =
  '<h2>The plan for V1-1 is ready</h2><p>x</p><ol class="steps"><li>One</li></ol><div class="acts">';
const HEAD = '<button type="button" class="btn " data-do="takeover">Take over</button>';

test('shows every part of the plan', () => {
  const body = unguard(page(PLANNED).panel()?.body ?? '');
  for (const part of ['The goal', 'Not this', 'The cause', 'Sum it up', 'a.test.ts']) {
    assert.ok(body.includes(part), part);
  }
  assert.doesNotMatch(body, /<b>/);
  assert.ok(body.includes('Edit <code>a.ts</code> &amp; save'));
  assert.ok(body.includes('<pre>if (a &lt; b) go();'));
});

test('says which tests are hidden from the builder', () => {
  const tests: RunDetail['tests'] = [{ path: 'h.test.ts', content: 'x', set: 'hidden' }];
  assert.match(
    unguard(page({ ...PLANNED, tests }).panel()?.body ?? ''),
    /hidden from the builder/i,
  );
});

test('says so when there is no plan yet', () => {
  assert.match(unguard(page({}).panel()?.body ?? ''), /no plan yet/i);
});

test('the button opens the panel', () => {
  const { app } = page(PLANNED);
  app.DO.plan?.('');
  assert.deepEqual(app.S.panel, { kind: 'plan' });
});

test('the plan card gets a button beneath its steps', () => {
  const html = honest(CARD, page(PLANNED).facts, 'live');
  assert.match(
    html,
    /<\/ol><div class="acts"><button[^>]*data-do="plan"[^>]*>Read the whole plan</,
  );
});

test('the head of a run gets a button only when there is a plan', () => {
  const seen = honest(HEAD, page(PLANNED).facts, 'live');
  assert.match(seen, /data-do="plan"[^>]*>Plan<\/button><button[^>]*data-do="takeover"/);
  assert.doesNotMatch(honest(HEAD, page({}).facts, 'live'), /data-do="plan"/);
});
