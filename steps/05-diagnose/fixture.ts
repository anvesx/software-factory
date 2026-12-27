/** A real remote, a real workDir and a fake agent, ready for one diagnose run. */
import type { AgentTask, Worker } from '#contracts/ports/work/agent.ts';
import { FakeAgent } from '#packages/test-kit/fakes.ts';
import { openSandbox } from '#packages/test-kit/open-sandbox.ts';
import { makeRemote, tempDir } from '#packages/test-kit/repo.ts';
import { sampleContext, sampleRepo } from '#packages/test-kit/samples.ts';
import { diagnoseStep } from './diagnose.ts';

export const good = JSON.stringify({ cause: 'The total is not rounded.', files: ['src/total.ts'] });

export async function setUp(
  answers: string[],
  act?: (task: AgentTask) => Promise<void>,
  setup = ['true'],
) {
  const remote = await makeRemote({ 'src/total.ts': 'old\n' });
  const agent = new FakeAgent(answers, act);
  const context = sampleContext({ repo: sampleRepo({ remoteUrl: remote.url, setup }) });
  await context.evidence.add('intent', { goal: 'Round the total', outOfScope: ['Tax'] });
  await context.evidence.add('answer', { author: 'asha', text: 'Two decimals' });
  const deps: Parameters<typeof diagnoseStep>[0] = {
    agent,
    sandbox: openSandbox(),
    workDir: await tempDir(),
    worker: 'sonnet' as Worker,
  };
  const run = () => diagnoseStep(deps)(context);
  return { remote, agent, context, run };
}
