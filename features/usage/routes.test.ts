import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BadRequest, NotFound } from '#contracts/api/http.ts';
import { usageRoutes } from './routes.ts';
import { NOON, usageRig } from './usage-rig.ts';

const DAY_MS = 86_400_000;
test('both routes are for admins only', () => {
  const routes = usageRoutes({} as never);
  assert.deepEqual(
    routes.map((route) => route.needs),
    ['see-usage', 'see-usage'],
  );
});

test('the page counts the last 30 days unless it asks for 7 or 90', async () => {
  const { asked, get } = usageRig();
  for (const [query, days] of [
    [{}, 30],
    [{ days: '7' }, 7],
    [{ days: '90' }, 90],
  ] as const) {
    assert.equal((await get(query)).days, days);
    const from = new Date(NOON.getTime() - days * DAY_MS);
    assert.deepEqual(asked, { customerId: 'devx', period: { from, to: NOON } });
  }
});

test('the total holds every call, also those outside a run, and dates are text', async () => {
  const view = await usageRig().get();
  assert.deepEqual([view.started, view.solved, view.microsPerSolved], [2, 1, 200]);
  assert.equal(view.total.micros, 900);
  assert.equal(view.machineMicrosPerMonth, null);
  assert.deepEqual(
    view.runs.map((run) => run.endedAt),
    [NOON.toISOString(), null],
  );
});

test('any other number of days is refused', async () => {
  for (const days of ['', '0', '31', '07', '7.0', '-7', 'all', '1e1']) {
    await assert.rejects(usageRig().get({ days }), BadRequest);
  }
});

test("a run's questions carry the exact prompt, and an unknown run is not found", async () => {
  const { calls } = await usageRig().getRun('run-1');
  assert.deepEqual([calls[0]?.prompt, calls[0]?.at], ['Write the plan', NOON.toISOString()]);
  await assert.rejects(usageRig().getRun('nobody'), NotFound);
});
