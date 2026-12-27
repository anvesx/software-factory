/** A real git room with the approved test in it. Only the agent is a stand-in that edits files. */
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { AgentTask } from '#contracts/ports/work/agent.ts';
import { openRunRoom, startBuild } from '#packages/run-rooms/run-rooms.ts';
import { FakeAgent } from '#packages/test-kit/fakes.ts';
import { openSandbox } from '#packages/test-kit/open-sandbox.ts';
import { makeRemote, tempDir } from '#packages/test-kit/repo.ts';
import { sampleContext, sampleRepo, sampleRun, sampleTicket } from '#packages/test-kit/samples.ts';
import { buildStep } from './build.ts';

export const VISIBLE = { path: 'src/total.test.mjs', content: 'expects 0.30\n' };
const HIDDEN = { path: 'src/secret.test.mjs', content: 'expects nine pence\n' };
export const edit = (name: string, text: string) => (task: AgentTask) =>
  writeFile(path.join(task.cwd, name), text);

export async function setUp(act?: (task: AgentTask) => Promise<void>, over = sampleTicket()) {
  const { url, commit } = await makeRemote({ 'src/total.mjs': 'old\n', 'other.txt': 'keep\n' });
  const workDir = await tempDir();
  const room = await openRunRoom({ workDir, runId: 'run-1', name: 'build', remoteUrl: url });
  const start = await startBuild(room, commit, [VISIBLE]);
  const agent = new FakeAgent(['done', 'done'], act);
  const context = sampleContext({
    ticket: over,
    repo: sampleRepo({ remoteUrl: url }),
    run: sampleRun({ attempt: 1 }),
  });
  const { evidence } = context;
  await evidence.add('plan', { summary: 'Round it', steps: ['Round'], paths: ['src/total.mjs'] });
  await evidence.add('visible-tests', { worker: 'glm', files: [VISIBLE], names: ['shows 0.30'] });
  await evidence.add('hidden-tests', { worker: 'glm', files: [HIDDEN], names: ['nine pence'] });
  const sandbox = openSandbox();
  const workers = ['sonnet', 'codex'] as const;
  const step = buildStep({ agent, workers, sandbox, workDir, timeoutMs: 1000 });
  return { step, context, evidence, agent, room, start, commit };
}
