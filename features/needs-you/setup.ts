/** A run that waits for a person, and a way to call the routes on it, for the tests here. */
import assert from 'node:assert/strict';
import type { Run } from '#contracts/handoff/run.ts';
import { planHash } from '#packages/fingerprint/hashes.ts';
import { FakeSigner } from '#packages/test-kit/fakes.ts';
import { MemoryRunStore } from '#packages/test-kit/memory-store.ts';
import { sampleRun } from '#packages/test-kit/samples.ts';
import { decisionRoutes } from './routes.ts';

export async function world(over: Partial<Run> = {}, starter: string | null = 'Asha@example.com') {
  const store = new MemoryRunStore();
  const signer = new FakeSigner();
  const created = await store.create(sampleRun(over));
  const run = starter ? await store.save(created, created, starter, 'Run started') : created;
  const evidence = store.evidence(run);
  const tests = { worker: 'glm', files: [], names: ['adds'] };
  await evidence.add('plan', { summary: 'Add', steps: ['Add'], paths: ['src'] });
  await evidence.add('visible-tests', tests);
  await evidence.add('hidden-tests', tests);
  const hash = (await planHash(evidence)) ?? '';
  const routes = decisionRoutes({ store, signer, customerId: 'devx', now: () => new Date(0) });

  const call = (action: string, email: string, body: unknown, id = run.id) => {
    const route = routes.find((r) => r.path === `/api/runs/:id/${action}`);
    assert.ok(route);
    const me = { id: email, email, name: email, role: 'owner' as const };
    return route.handle({ me, params: { id }, query: {}, body });
  };
  const now = async () => (await store.get(run.id)) as Run;
  return { store, signer, evidence, hash, run, routes, call, now };
}
