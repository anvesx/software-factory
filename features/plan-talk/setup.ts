/** A run that waits for its plan to be approved, and a way to call the plan's routes, for the tests here. */
import assert from 'node:assert/strict';
import type { Role } from '#contracts/api/console.ts';
import type { ApiRoute } from '#contracts/api/http.ts';
import type { PlanTalk } from '#contracts/api/plan-talk.ts';
import type { EvidenceLog } from '#contracts/handoff/evidence.ts';
import type { Run } from '#contracts/handoff/run.ts';
import { planHash } from '#packages/fingerprint/hashes.ts';
import { MemoryRunStore } from '#packages/test-kit/memory-store.ts';
import { sampleRun } from '#packages/test-kit/samples.ts';
import { planTalkRoutes } from './routes.ts';

type SentBack = { email: string; planHash: string; text: string };
type Who = { email?: string; role?: Role };

export async function world(over: Partial<Run> = {}) {
  const store = new MemoryRunStore();
  const run = await store.create(
    sampleRun({ state: 'specified', waitingFor: 'plan-approval', ...over }),
  );
  const evidence = store.evidence(run);
  const sentBack: SentBack[] = [];
  let ids = 0;

  const routes = planTalkRoutes({
    store,
    customerId: 'devx',
    titleOf: async () => 'Round the total',
    newId: () => `c${++ids}`,
    can: (role, action) => action === 'answer' || role === 'owner',
    sendBack: async (_run, email, hash, text) => {
      sentBack.push({ email, planHash: hash, text });
    },
  });

  const call = callerFor(routes, run.id);
  const look = async (who?: Who) => (await call('plan', undefined, who)) as PlanTalk;
  const planned = (summary: string) => addPlan(evidence, summary);
  return { store, run, evidence, planned, routes, call, look, sentBack };
}

function callerFor(routes: ApiRoute[], runId: string) {
  return async (path: string, body?: unknown, who: Who = {}) => {
    const { email = 'mia@example.com', role = 'owner' } = who;
    const method = body === undefined ? 'GET' : 'POST';
    const route = routes.find((r) => r.path === `/api/runs/:id/${path}` && r.method === method);
    assert.ok(route, `${method} ${path}`);
    const me = { id: email, email, name: email, role };
    return route.handle({ me, params: { id: runId }, query: {}, body });
  };
}

/** A new plan with both sets of tests. Returns its hash. */
async function addPlan(evidence: EvidenceLog, summary: string) {
  const tests = { worker: 'glm', files: [], names: ['adds'] };
  await evidence.add('plan', { summary, steps: ['Add'], paths: ['src'] });
  await evidence.add('visible-tests', tests);
  await evidence.add('hidden-tests', tests);
  return (await planHash(evidence)) ?? '';
}
