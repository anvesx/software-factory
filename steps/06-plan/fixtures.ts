/** A run that has been diagnosed, with a real repo behind it, for the plan step's tests. */
import type { Plan } from '#contracts/handoff/evidence.ts';
import type { Worker } from '#contracts/ports/agent.ts';
import { FakeAgent } from '#packages/test-kit/fakes.ts';
import { makeRemote, tempDir } from '#packages/test-kit/repo.ts';
import { sampleContext, sampleRepo } from '#packages/test-kit/samples.ts';
import { planStep } from './plan.ts';

export const good: Plan = { summary: 'Round the total', steps: ['Round it'], paths: ['src/a.ts'] };

export async function setUp(...answers: Partial<Plan>[]) {
  const { url, commit } = await makeRemote({ 'src/a.ts': 'one' });
  const context = sampleContext({
    repo: sampleRepo({ remoteUrl: url, protectedPaths: ['src/keys'] }),
  });
  await context.evidence.add('intent', { goal: 'Show 0.30', outOfScope: ['currencies'] });
  await context.evidence.add('diagnosis', {
    base: commit,
    cause: 'No rounding',
    files: ['src/a.ts'],
  });
  const agent = new FakeAgent(answers.map((answer) => JSON.stringify(answer)));
  const workDir = await tempDir();
  const step = planStep({ agent, workDir, worker: 'sonnet' as Worker });
  return { context, agent, workDir, run: () => step(context) };
}
