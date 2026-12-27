/** Step 06: records the plan a person will approve, and replans when they leave a note on it. */
import type { EvidenceMap, Plan } from '#contracts/handoff/evidence.ts';
import type { Step, StepContext } from '#contracts/handoff/step.ts';
import type { Agent, Worker } from '#contracts/ports/work/agent.ts';
import { planHash } from '#packages/fingerprint/hashes.ts';
import { draftPlan } from './draft-plan.ts';

export function planStep(deps: { agent: Agent; workDir: string; worker: Worker }): Step {
  return async (context) => {
    const { evidence } = context;
    const old = await evidence.latest('plan');
    const notes = await evidence.all('plan-note');
    const noted = await isAboutCurrentPlan(notes.at(-1), evidence);
    if (old && !noted) return { kind: 'done', note: 'The plan is current' };

    const replaces: Plan | null = noted ? old : null;
    const plan = await draftPlan(deps, context, { notes, replaces });
    await evidence.add('plan', plan);
    return { kind: 'done', note: `Planned: ${plan.summary}` };
  };
}

async function isAboutCurrentPlan(
  note: EvidenceMap['plan-note'] | undefined,
  evidence: StepContext['evidence'],
): Promise<boolean> {
  return note !== undefined && note.planHash === (await planHash(evidence));
}
