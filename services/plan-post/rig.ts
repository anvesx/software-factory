/** A run that waits for its plan's approval, and a ticket system that keeps its comments. */
import type { EvidenceLog } from '#contracts/handoff/evidence.ts';
import type { Run } from '#contracts/handoff/run.ts';
import type { NoteFile, TicketSource } from '#contracts/ports/work/ticket-source.ts';
import { MemoryRunStore } from '#packages/test-kit/memory-store.ts';
import { sampleRun, sampleTicket } from '#packages/test-kit/samples.ts';
import { planPoster } from './plan-post.ts';

type Posted = { id: string; author: string; text: string; file: NoteFile | undefined };
type Broken = { why: string; only: string };

export async function rig(over: { waitingFor?: 'merge-approval' } = {}) {
  const store = new MemoryRunStore();
  const posted: Posted[] = [];
  const logged: string[] = [];
  const broken = { why: '', only: '' };
  const clock = { now: 1_000_000 };
  const tickets = makeTickets(posted, broken);
  const add = (id: string, ticketId: string) => addRun(store, over, id, ticketId);
  const run = await add('run-1', 'V1-900');
  const planned = (summary: string, of: Run = run) => addPlanned(store.evidence(of), summary);
  const again = () => makePoster({ store, tickets, run, clock, logged });
  return { store, posted, logged, broken, clock, add, run, planned, again, poster: again() };
}

function makeTickets(posted: Posted[], broken: Broken): TicketSource {
  return {
    list: async () => [],
    get: async (id) => sampleTicket({ id }),
    comment: async (id, author, text, file) => {
      if (broken.why && (!broken.only || broken.only === id)) throw new Error(broken.why);
      posted.push({ id, author, text, file });
    },
    close: async () => undefined,
  };
}

async function addRun(
  store: MemoryRunStore,
  over: { waitingFor?: 'merge-approval' },
  id: string,
  ticketId: string,
): Promise<Run> {
  const run = sampleRun({ id, ticketId, state: 'specified', waitingFor: 'plan-approval', ...over });
  await store.create(run);
  return run;
}

function makePoster(parts: {
  store: MemoryRunStore;
  tickets: TicketSource;
  run: Run;
  clock: { now: number };
  logged: string[];
}) {
  const { store, tickets, run, clock, logged } = parts;
  return planPoster({
    store,
    customerId: run.customerId,
    tickets: async () => tickets,
    pageOf: (each) => `http://factory.test/plan.html?run=${each.id}`,
    now: () => clock.now,
    log: (line: string) => logged.push(line),
  });
}

async function addPlanned(evidence: EvidenceLog, summary: string): Promise<void> {
  await evidence.add('intent', { goal: 'Wave', outOfScope: [] });
  await evidence.add('diagnosis', { base: 'abc', cause: 'No wave', files: ['greet.mjs'] });
  await evidence.add('plan', { summary, steps: ['Write it'], paths: ['greet.mjs'] });
  const file = { path: 'wave.test.mjs', content: 'waves' };
  await evidence.add('visible-tests', { worker: 'one', files: [file], names: ['waves'] });
  const secret = { path: 'hidden.test.mjs', content: 'SECRET' };
  await evidence.add('hidden-tests', { worker: 'two', files: [secret], names: ['SECRET'] });
}
