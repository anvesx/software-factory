/** One ticket, clicked from start to merged, by the two people it takes. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RunSummary } from '#contracts/api/console.ts';
import { browserFactory } from '../rig/factory.ts';
import { everything, flows, press, sees } from '../rig/look.ts';

test('two people take a ticket from start to merged', { timeout: 300_000 }, async (t) => {
  const factory = await browserFactory(t);
  const owner = await factory.open('owner', 'owner');
  await press(owner.page, /^Start V1-900/);
  await sees(owner.page, 'The plan for V1-900 is ready');
  assert.doesNotMatch(await everything(owner.page), /Tickets ready to start/i);
  assert.equal(await flows(owner.page, '.gatecard .steps li'), true);

  const [run] = (await factory.api.get('/api/runs')) as [RunSummary];
  await press(owner.page, 'Approve the plan');
  await factory.api.until(run.id, (now) => now.waitingFor === 'merge-approval');
  await press(owner.page, 'Approve the merge');
  await sees(owner.page, 'You asked for this work.');
  const kept = await factory.api.until(run.id, () => true);
  assert.equal(kept.waitingFor, 'merge-approval');
  assert.deepEqual(
    owner.errors.filter((line) => !line.includes('403')),
    [],
  );
  await owner.close();

  const approver = await factory.open('approver', 'approver');
  await press(approver.page, 'Approve the merge');
  await factory.api.until(run.id, (now) => now.state === 'closed');
  await sees(approver.page, /merged/i);
  assert.match(await factory.made.onMain('greet.mjs'), /wave/);
  assert.deepEqual(approver.errors, []);
  await approver.close();
});
