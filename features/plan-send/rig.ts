/** A run that waits for its plan, and a stand-in for the plan-talk functions, for the plan-send tests. */
import { BadRequest, NotFound } from '#contracts/api/http.ts';
import type { PlanSendResponse } from '#contracts/api/workspace/plan-send.ts';
import { planHash } from '#packages/fingerprint/hashes.ts';
import { MemoryRunStore } from '#packages/test-kit/memory-store.ts';
import { addPlan } from '#packages/test-kit/plan-helper.ts';
import { sampleRun } from '#packages/test-kit/samples.ts';
import type { Posted, Remarks } from './batch.ts';
import { planSendRoutes } from './routes.ts';

export const BATCH = '3f0c1c9e-4a7b-4c11-9d52-0a1b2c3d4e5f';
const ME = { id: 'mia', email: 'mia@example.com', name: 'Mia', role: 'owner' } as const;

export async function world(over = {}) {
  const store = new MemoryRunStore();
  const run = await store.create(sampleRun({ waitingFor: 'plan-approval', ...over }));
  const evidence = store.evidence(run);
  const hash = await addPlan(evidence, 'First plan');
  const posted: Posted[] = [];
  const post = async (said: Posted) => void posted.push(said);
  const [route] = planSendRoutes({ ...remarksOf(store), post });
  const send = (body: object) =>
    route?.handle({
      ...{ me: ME, params: { id: run.id }, query: {} },
      body: { planHash: hash, batchId: BATCH, ...body },
    }) as Promise<PlanSendResponse>;
  return { evidence, send, posted };
}

function remarksOf(store: MemoryRunStore): Omit<Remarks, 'post'> {
  let n = 0;
  return {
    newId: () => `c${++n}`,
    async findPlan(id) {
      const run = await store.get(id ?? '');
      if (run === null) throw new NotFound('There is no such run.');
      const evidence = store.evidence(run);
      const hash = (await planHash(evidence)) ?? '';
      return { run, evidence, hash, open: run.waitingFor === 'plan-approval' };
    },
    async addComment(plan, author, id, f) {
      say(f.text);
      const { section, quote, text } = f as { section: string; quote: string; text: string };
      const body = { id, author, section, quote, text, planHash: plan.hash };
      await plan.evidence.add('plan-comment', body);
    },
    async addQuestion(plan, author, f) {
      say(f.text);
      const last = (await plan.evidence.all('plan-chat')).at(-1);
      if (typeof last?.author === 'string') throw new BadRequest('The agent is still answering.');
      const body = { author, text: String(f.text), planHash: plan.hash };
      await plan.evidence.add('plan-chat', body);
    },
  };
}

function say(text: unknown): void {
  if (typeof text !== 'string' || text.trim() === '') throw new BadRequest('Write something.');
}
