/** Asks the two test writers in turn, and keeps only tests that pass the checks. */
import type { EvidenceMap, TestSet } from '#contracts/handoff/evidence.ts';
import type { Agent, Worker } from '#contracts/ports/work/agent.ts';
import type { Check } from '#packages/agent-kit/ask-json.ts';
import { askJson } from '#packages/agent-kit/ask-json.ts';
import { brokenCopies } from './checks/broken-copies.ts';
import type { Bench } from './checks/checks.ts';
import { newTests } from './checks/checks.ts';
import { copiesPrompt, hiddenPrompt, visiblePrompt } from './prompts.ts';

export type Writers = { agent: Agent; visibleAgent: Worker; hiddenAgent: Worker };
type Approved = { plan: EvidenceMap['plan']; diagnosis: EvidenceMap['diagnosis'] };
type Question<T> = { worker: Worker; prompt: string; check: Check<T> };

const TEN_MINUTES = 600_000;

export async function writeTests(writers: Writers, bench: Bench, { plan, diagnosis }: Approved) {
  const { agent, visibleAgent } = writers;
  const brief = { ticket: bench.ticket, repoFiles: bench.repoFiles };
  const visible = await askWriter(agent, bench.root, {
    worker: visibleAgent,
    prompt: visiblePrompt(brief, plan, diagnosis),
    check: newTests(bench, visibleAgent, null),
  });
  return { visible, hidden: await writeHidden(writers, bench, visible) };
}

function askWriter<T>(agent: Agent, cwd: string, { worker, prompt, check }: Question<T>) {
  const task = { worker, prompt, cwd, mode: 'read' as const, timeoutMs: TEN_MINUTES };
  return askJson(agent, task, check);
}

/** A backfill's code already works, so its second writer breaks copies of it instead. */
function writeHidden({ agent, hiddenAgent: worker }: Writers, bench: Bench, visible: TestSet) {
  const brief = { ticket: bench.ticket, repoFiles: bench.repoFiles };
  if (bench.ticket.type === 'test-backfill') {
    const check = brokenCopies(bench, worker, visible);
    return askWriter(agent, bench.root, { worker, prompt: copiesPrompt(brief), check });
  }
  const check = newTests(bench, worker, visible);
  return askWriter(agent, bench.root, { worker, prompt: hiddenPrompt(brief), check });
}
