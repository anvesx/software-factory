/** Asks one agent for the plan a person will approve, and keeps only a plan that passes the checks. */
import type { Step } from '#contracts/handoff/step.ts';
import type { Agent, AgentTask, Worker } from '#contracts/ports/agent.ts';
import { askJson } from '#packages/agent-kit/ask-json.ts';
import { fingerprint } from '#packages/fingerprint/fingerprint.ts';
import { planHash } from '#packages/fingerprint/hashes.ts';
import { openRunRoom } from '#packages/run-rooms/run-rooms.ts';
import { checkPlan } from './check-plan.ts';
import { planPrompt } from './prompt.ts';

const TIMEOUT_MS = 10 * 60_000;

export function planStep(deps: { agent: Agent; workDir: string; worker: Worker }): Step {
  return async (context) => {
    const { run, ticket, repo, evidence } = context;
    const old = await evidence.latest('plan');
    const notes = await evidence.all('plan-note');
    const newest = notes.at(-1);
    const noted = newest !== undefined && newest.planHash === (await planHash(evidence));
    if (old && !noted) return { kind: 'done', note: 'The plan is current' };

    const intent = await evidence.latest('intent');
    if (!intent) throw new Error('The plan needs the "intent" evidence');
    const diagnosis = await evidence.latest('diagnosis');
    if (!diagnosis) throw new Error('The plan needs the "diagnosis" evidence');
    const answers = await evidence.all('answer');

    const { workDir, worker } = deps;
    const place = {
      workDir,
      runId: run.id,
      name: 'read' as const,
      remoteUrl: repo.remoteUrl,
    } as const;
    const room = await openRunRoom(place);
    // A repeat may find the room gone, and the agent must read the code that was diagnosed.
    await room.checkout(diagnosis.base);

    const prompt = planPrompt(context, { intent, diagnosis, answers, notes });
    const task = {
      worker,
      mode: 'read' as const,
      cwd: room.files,
      timeoutMs: TIMEOUT_MS,
    };
    const { type, allowedPaths } = ticket;
    const bounds = { type, allowedPaths, protectedPaths: repo.protectedPaths };
    const plan = await askJson(deps.agent, { ...task, prompt } satisfies AgentTask, (value) => {
      const next = checkPlan(value, bounds);
      if (noted && fingerprint(next) === fingerprint(old)) {
        throw new Error('This is the same plan. The person asked for a change, see plan-note');
      }
      return next;
    });
    await evidence.add('plan', plan);
    return { kind: 'done', note: `Planned: ${plan.summary}` };
  };
}
