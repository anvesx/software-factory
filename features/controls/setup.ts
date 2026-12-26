/** A store with one run, and a way to call the control routes on it, for these tests. */
import assert from 'node:assert/strict';
import type { Run } from '#contracts/handoff/run.ts';
import { MemoryRunStore } from '#packages/test-kit/memory-store.ts';
import { sampleRun } from '#packages/test-kit/samples.ts';
import { controlRoutes } from './controls.ts';

const me = { id: 'asha', email: 'asha@example.com', name: 'Asha', role: 'owner' as const };

export async function setup(over: Partial<Run> = {}) {
  const store = new MemoryRunStore();
  await store.create(sampleRun({ state: 'building', attempt: 2, ...over }));
  const routes = controlRoutes({ store, customerId: 'devx' });
  const post = async (name: string, body?: unknown, id = 'run-1') => {
    const route = routes.find((r) => r.path === `/api/runs/:id/${name}`);
    assert.ok(route, `no ${name} route`);
    return route.handle({ me, params: { id }, query: {}, body });
  };
  return { store, routes, post };
}
