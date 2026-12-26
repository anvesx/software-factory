/** A repo, approved evidence and the step under test, shared by the cases in `begin.test.ts`. */
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import { planHash } from '#packages/fingerprint/hashes.ts';
import { FakeSigner } from '#packages/test-kit/fakes.ts';
import { openSandbox } from '#packages/test-kit/open-sandbox.ts';
import { makeRemote, tempDir } from '#packages/test-kit/repo.ts';
import { sampleContext, sampleRepo } from '#packages/test-kit/samples.ts';
import { beginStep } from './begin.ts';

export const visible = { path: 'v.test.mjs', content: '// v\n' };
export const hidden = { path: 'h.test.mjs', content: '// h\n' };

export async function harness(files: Record<string, string> = {}, over: Partial<RepoProfile> = {}) {
  const remote = await makeRemote({ 'a.txt': 'ok\n', ...files });
  const repo = sampleRepo({ remoteUrl: remote.url, fullCheck: ['true'], ...over });
  const [workDir, signer, sandbox] = [await tempDir(), new FakeSigner(), openSandbox()];
  const ctx = sampleContext({ repo });
  await ctx.evidence.add('plan', { summary: 'p', steps: ['s'], paths: ['a.txt'] });
  await ctx.evidence.add('visible-tests', { worker: 'w', names: ['v'], files: [visible] });
  await ctx.evidence.add('hidden-tests', { worker: 'w', names: ['h'], files: [hidden] });
  await ctx.evidence.add('diagnosis', { base: remote.commit, cause: 'c', files: ['a.txt'] });
  const approval = { runId: 'run-1', approver: 'boss', planHash: '' };
  approval.planHash = (await planHash(ctx.evidence)) ?? '';
  await ctx.evidence.add('plan-approval', await signer.sign(approval));
  const place = { workDir, runId: 'run-1', name: 'build', remoteUrl: remote.url } as const;
  const step = beginStep({ signer, sandbox, workDir });
  return { step, ctx, sandbox, base: remote.commit, place };
}
