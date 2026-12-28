/** Choosing a period or a run: what is asked, late answers, and failed reads. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Refusal } from '../../accounts/api.ts';
import { settled } from '../../fake-wire.ts';
import { unguard } from '../../sign-in/guard.ts';
import { call, run, usage } from './fixtures.ts';
import { usagePage } from './page.ts';

test('arriving reads 7 days, and each button reads its own period', () => {
  const page = usagePage('admin');
  page.arrive();
  page.press('udays', '30');
  page.press('udays', '90');
  page.press('udays', '12');
  const paths = page.asked.map((one) => one.path);
  assert.deepEqual(paths, ['/api/usage?days=7', '/api/usage?days=30', '/api/usage?days=90']);
  assert.match(page.html(), /aria-pressed="true">90 days/);
});

test('a late answer for an earlier period does not replace a newer one', async () => {
  const page = usagePage('admin');
  page.arrive();
  page.press('udays', '30');
  page.asked[1]?.answer(usage({ days: 30, solved: 30 }));
  page.asked[0]?.answer(usage({ solved: 7 }));
  await settled();
  assert.ok(unguard(page.html()).includes('<b>30</b>'));
  assert.ok(!unguard(page.html()).includes('<b>7</b>'));
});

test('a failed read says so, and Try again reads it again', async () => {
  const page = usagePage('admin');
  page.arrive();
  page.asked[0]?.refuse(new Refusal(0, 'The server did not answer.'));
  await settled();
  assert.ok(unguard(page.html()).includes('Could not read usage. The server did not answer.'));
  page.press('uretry');
  page.asked[1]?.answer(usage());
  await settled();
  assert.ok(!unguard(page.html()).includes('Could not read usage.'));
});

test('a run opens to its questions, and a late answer for another run is dropped', async () => {
  const page = usagePage('admin');
  page.arrive();
  page.asked[0]?.answer(usage({ runs: [run(), run({ runId: 'r2' })] }));
  await settled();
  page.press('urun', 'r1');
  page.press('urun', 'r2');
  assert.equal(page.asked[2]?.path, '/api/usage/runs/r2');
  page.asked[2]?.answer({ calls: [call({ prompt: 'second' })] });
  page.asked[1]?.answer({ calls: [call({ prompt: 'first' })] });
  await settled();
  assert.ok(unguard(page.html()).includes('second'));
  assert.ok(!unguard(page.html()).includes('first'));
  page.press('urun', 'r2');
  assert.ok(!page.html().includes('<pre'));
});

test('a session that ended goes back to sign-in', async () => {
  const page = usagePage('admin');
  page.arrive();
  page.asked[0]?.refuse(new Refusal(401, 'no'));
  await settled();
  assert.equal(page.S.route, 'sign-in');
});
