/** Asks one agent for a plan in a copy of the code, and keeps only a plan that passes the checks. */
import type { EvidenceMap, Plan } from '#contracts/handoff/evidence.ts';
import type { StepContext } from '#contracts/handoff/step.ts';
import type { Agent, AgentTask, Worker } from '#contracts/ports/work/agent.ts';
import type { Check } from '#packages/agent-kit/ask-json.ts';
import { askJson } from '#packages/agent-kit/ask-json.ts';
import { fingerprint } from '#packages/fingerprint/fingerprint.ts';
import type { GitRoom } from '#packages/git-room/room.ts';
import { openRunRoom } from '#packages/run-rooms/run-rooms.ts';
import { checkPlan } from './checks/check-plan.ts';
import { planPrompt } from './prompt.ts';
import { checkStudy } from './study/check-study.ts';
import { planFacts } from './study/facts.ts';
import { readStudy } from './study/read-study.ts';

const TIMEOUT_MS = 10 * 60_000;

type Planner = { agent: Agent; workDir: string; worker: Worker };
/** `replaces` is the plan a person left a note on, so the same one is not accepted again. */
type Revision = { notes: EvidenceMap['plan-note'][]; replaces: Plan | null };

export async function draftPlan(
  { agent, workDir, worker }: Planner,
  context: StepContext,
  { notes, replaces }: Revision,
): Promise<Plan> {
  const { run, repo, evidence } = context;
  const known = await knownSoFar(evidence);
  const { base, files } = known.diagnosis;
  const place = { workDir, runId: run.id, name: 'read' as const, remoteUrl: repo.remoteUrl };
  const room = await openRunRoom(place);
  await room.checkout(base);
  const facts = await planFacts(room, base, files);

  const prompt = planPrompt(context, { ...known, notes, facts });
  const task = { worker, mode: 'read' as const, cwd: room.files, timeoutMs: TIMEOUT_MS };
  const check = draftCheck(context, { room, base, replaces });
  return askJson(agent, { ...task, prompt } satisfies AgentTask, check);
}

async function knownSoFar(evidence: StepContext['evidence']) {
  const intent = await evidence.latest('intent');
  if (!intent) throw new Error('The plan needs the "intent" evidence');
  const diagnosis = await evidence.latest('diagnosis');
  if (!diagnosis) throw new Error('The plan needs the "diagnosis" evidence');
  return { intent, diagnosis, answers: await evidence.all('answer') };
}

type Against = { room: GitRoom; base: string; replaces: Plan | null };

function draftCheck({ ticket, repo }: StepContext, against: Against): Check<Plan> {
  const { room, base, replaces } = against;
  const { type, allowedPaths } = ticket;
  const bounds = { type, allowedPaths, protectedPaths: repo.protectedPaths };
  return async (value) => {
    const next = checkPlan(value, bounds);
    if (replaces && fingerprint(next) === fingerprint(replaces)) {
      throw new Error('This is the same plan. The person asked for a change, see plan-note');
    }
    if (!next.study) throw new Error('The plan must have a "study"');
    const study = readStudy(next.study);
    return { ...next, study: await checkStudy(room, base, study, next.paths) };
  };
}
