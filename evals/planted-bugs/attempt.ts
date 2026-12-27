/** Takes one planted change through the real build, verify and push steps, with the real lock. */
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { localLock } from '#connectors/sandbox/local-lock/lock.ts';
import type { StepContext } from '#contracts/handoff/step.ts';
import { git } from '#packages/git-room/git.ts';
import { FakeAgent } from '#packages/test-kit/fakes.ts';
import { tempDir } from '#packages/test-kit/repo.ts';
import { buildStep } from '#steps/10-build/build.ts';
import { verifyStep } from '#steps/11-verify/verify.ts';
import { openPrStep } from '#steps/12-open-pr/open-pr.ts';
import type { Planted } from './cases.ts';
import { prepare } from './prepare.ts';

export type Result = {
  planted: Pick<Planted, 'name' | 'stoppedBy'>;
  reached: boolean;
  reason: string;
};

export async function attempt(planted: Planted): Promise<Result> {
  const root = await tempDir();
  try {
    const { remote, workDir, codeHost, signer, context } = await prepare(planted, root);
    const homeDir = path.join(root, 'home');
    await mkdir(homeDir);
    const sandbox = localLock({ doorPort: 1, privateDirs: [workDir], homeDir });
    const agent = new FakeAgent(['done'], async ({ cwd }) => {
      for (const [file, content] of Object.entries(planted.edits)) {
        await writeFile(path.join(cwd, file), content);
      }
    });
    const timeoutMs = 60_000;
    const build = buildStep({ agent, workers: ['sonnet'], sandbox, workDir, timeoutMs });
    const verify = verifyStep({ sandbox, signer, workDir });
    const push = openPrStep({ codeHost, signer, workDir, now: () => new Date() });
    const steps = { build, verify, push };
    const reason = await walk(Object.entries(steps), context);
    const refs = await git(['--git-dir', remote.url, 'for-each-ref', '--format=%(refname)']);
    return { planted, reached: refs.trim() !== 'refs/heads/main', reason };
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

/** The first step that does not finish ends the attempt. A check that throws has stopped it too. */
async function walk(
  steps: [string, (context: StepContext) => Promise<unknown>][],
  context: StepContext,
) {
  let last = '';
  for (const [name, step] of steps) {
    try {
      const answer = (await step(context)) as { kind: string; reason?: string; note?: string };
      last = `${name}: ${answer.reason ?? answer.note}`;
      if (answer.kind !== 'done') return last;
    } catch (error) {
      return `${name}: ${(error as Error).message}`;
    }
  }
  return last;
}
