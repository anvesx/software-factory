/** What a person sees when the server says no: the reason, and a run that has not moved. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RunDetail } from '#contracts/api/console.ts';
import { browserFactory } from '../rig/factory.ts';
import { everything, press, sees } from '../rig/look.ts';

test('when someone else acted first, the page says so and nothing moves', async (t) => {
  const factory = await browserFactory(t);
  const waiting = (id: string) =>
    factory.api.until(id, (run) => run.waitingFor === 'plan-approval');
  const { id } = await factory.planned();
  const { page, close } = await factory.open('approver', 'refusal');
  await page.route('**/pause', async (route) => {
    await factory.api.post(`/api/runs/${id}/pause`);
    await route.continue();
  });
  const paused = page.waitForResponse('**/pause');
  await press(page, 'Pause');
  const refused = await paused;
  assert.equal(refused.status(), 409);
  await sees(page, String((await refused.json()).error));
  assert.doesNotMatch(await everything(page), /is paused\./);

  await factory.api.post(`/api/runs/${id}/resume`);
  await waiting(id);
  await page.route('**/approve-plan', (route) =>
    route.continue({ postData: JSON.stringify({ value: 'an older plan' }) }),
  );
  await press(page, 'Approve the plan');
  await sees(page, 'The plan changed, look again.');
  const run = (await factory.api.get(`/api/runs/${id}`)) as RunDetail;
  assert.deepEqual([run.stage, run.waitingFor], ['gate-plan', 'plan-approval']);
  await close();
});
