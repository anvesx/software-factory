/** A waiting plan, an agent that says what a test tells it, and an answerer, for the tests here. */
import type { EvidenceLog } from '#contracts/handoff/evidence.ts';
import { planHash } from '#packages/fingerprint/hashes.ts';
import { FakeAgent } from '#packages/test-kit/fakes.ts';
import { MemoryRunStore } from '#packages/test-kit/memory-store.ts';
import { sampleRun, sampleTicket } from '#packages/test-kit/samples.ts';
import { planAnswerer } from './answerer.ts';

export async function rig(answers: string[], act: () => Promise<void> = async () => undefined) {
  const store = new MemoryRunStore();
  const run = await store.create(
    sampleRun({ ticketId: 'V1-900', state: 'specified', waitingFor: 'plan-approval' }),
  );
  const evidence = store.evidence(run);
  const agent = new FakeAgent(answers, act);
  const lines: string[] = [];
  const hash = async () => (await planHash(evidence)) ?? '';

  const planned = (summary: string) => addPlanned(evidence, summary);
  const ask = async (text: string) =>
    evidence.add('plan-chat', { author: 'mia@example.com', text, planHash: await hash() });
  const comment = async (text: string) => {
    const where = { id: 'c1', author: 'mia@example.com', section: 'Goal', quote: '' };
    await evidence.add('plan-comment', { ...where, text, planHash: await hash() });
  };
  const chat = async () =>
    (await evidence.all('plan-chat')).map(({ author, text }) => ({ author, text }));

  const answerer = makeAnswerer(store, agent, lines);
  const look = async () => {
    await answerer.tick();
    await answerer.idle();
  };
  await planned('First plan');
  return { store, run, agent, lines, answerer, planned, ask, comment, chat, look };
}

async function addPlanned(evidence: EvidenceLog, summary: string): Promise<void> {
  const tests = { worker: 'glm', files: [], names: ['adds'] };
  await evidence.add('plan', { summary, steps: ['Add'], paths: ['src'] });
  await evidence.add('visible-tests', tests);
  await evidence.add('hidden-tests', tests);
}

function makeAnswerer(store: MemoryRunStore, agent: FakeAgent, lines: string[]) {
  const worker = 'gemini-pro';
  return planAnswerer({
    store,
    customerId: 'devx',
    helper: async () => ({
      ticket: sampleTicket({ id: 'V1-900', title: 'Round the total' }),
      agent,
      worker,
      cwd: '/room',
    }),
    timeoutMs: 1000,
    log: (line) => lines.push(line),
  });
}
