/** Runs one step: not on a ticket text nobody screened, and once more when the agent fails. */
import type { Step, StepContext, StepResult } from '#contracts/handoff/step.ts';
import { AgentFailed } from '#contracts/ports/work/agent.ts';
import { ticketHash } from '#packages/fingerprint/hashes.ts';

export async function runStep(step: Step, context: StepContext): Promise<StepResult> {
  if (context.run.state !== 'received') {
    const screened = await context.evidence.latest('screen-result');
    if (screened?.textHash !== ticketHash(context.ticket)) {
      return { kind: 'failed', reason: 'The ticket text is not the text that was screened' };
    }
  }
  try {
    return await step(context);
  } catch (error) {
    if (!(error instanceof AgentFailed)) throw error;
    return await step(context);
  }
}
