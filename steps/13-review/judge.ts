/** Asks one reviewer about the diff, and reads its answer. */
import { mkdtemp } from 'node:fs/promises';
import path from 'node:path';
import type { EvidenceMap, Plan } from '#contracts/handoff/evidence.ts';
import type { Patch } from '#contracts/handoff/patch.ts';
import type { StepContext } from '#contracts/handoff/step.ts';
import type { Agent, Worker } from '#contracts/ports/work/agent.ts';
import { askJson } from '#packages/agent-kit/ask-json.ts';
import { asObject, textList } from '#packages/agent-kit/read-fields.ts';
import { openRunRoom } from '#packages/run-rooms/run-rooms.ts';
import { buildPrompt } from './prompt.ts';

type Verdict = Pick<EvidenceMap['review'], 'blocks' | 'findings'>;
type Question = {
  agent: Agent;
  worker: Worker;
  workDir: string;
  context: StepContext;
  patch: Patch;
  plan: Plan;
};

export async function judge(question: Question): Promise<Verdict> {
  const { agent, worker, workDir, context, patch, plan } = question;
  const { run, ticket, repo, evidence } = context;
  const place = { workDir, runId: run.id, name: 'build' as const, remoteUrl: repo.remoteUrl };
  const room = await openRunRoom(place);
  // --text: an attribute file in the change must not turn code into "binary files differ".
  const flags = ['--text', '--no-renames', '--no-ext-diff'];
  const diff = await room.git('diff', ...flags, patch.base, patch.commit);
  if (diff.length > 100_000) return { blocks: true, findings: ['too big to review'] };

  const change = { ticket, plan: JSON.stringify(plan, null, 2), diff, patchId: patch.patchId };
  const prompt = await buildPrompt(change, evidence);
  const cwd = await mkdtemp(path.join(workDir, run.id, 'review-'));
  const task = { worker, cwd, mode: 'read' as const, prompt };
  return askJson(agent, { ...task, timeoutMs: 600_000 }, readVerdict);
}

function readVerdict(value: unknown): Verdict {
  const from = asObject(value);
  const findings = textList(from, 'findings');
  const { blocks } = from;
  if (typeof blocks !== 'boolean') throw new Error('"blocks" must be true or false');
  if (findings.length > 10) throw new Error('Give at most 10 findings');
  if (findings.some((finding) => finding.trim() === '' || finding.length > 300)) {
    throw new Error('Each finding must be 1 to 300 characters');
  }
  if (blocks && findings.length === 0) throw new Error('A block needs at least one finding');
  return { blocks, findings };
}
