/** A real build room holding one change, ready for review. */
import path from 'node:path';
import type { CodeHost } from '#contracts/ports/work/code-host.ts';
import { openRunRoom } from '#packages/run-rooms/run-rooms.ts';
import { FakeAgent, FakeSigner, MemoryEvidence } from '#packages/test-kit/fakes.ts';
import { makeRemote, tempDir } from '#packages/test-kit/repo.ts';
import { sampleContext, sampleRepo } from '#packages/test-kit/samples.ts';
import { reviewStep } from './review.ts';

export const CLEAN = '{"blocks":false,"findings":[]}';

export async function scene(answers: string[], change = 'export const total = 2;\n') {
  const changed = await changedRoom(change);
  const { evidence, patch } = await reviewEvidence(changed);
  const comments: string[] = [];
  const codeHost = commentHost(changed.remote.url, comments);
  const agent = new FakeAgent(answers);
  const signer = new FakeSigner();
  const reviewers = ['codex', 'glm'] as const;
  const step = reviewStep({ agent, reviewers, codeHost, signer, workDir: changed.workDir });
  const context = sampleContext({ repo: changed.repo, evidence });
  const run = () => step(context);
  const parts = { agent, codeHost, signer, workDir: changed.workDir };
  return { ...parts, context, evidence, patch, comments, run };
}

async function changedRoom(change: string) {
  const remote = await makeRemote({ 'src/total.ts': 'export const total = 1;\n' });
  const workDir = await tempDir();
  const repo = sampleRepo({ remoteUrl: remote.url });
  const place = { workDir, runId: 'run-1', name: 'build' as const, remoteUrl: remote.url };
  const room = await openRunRoom(place);
  await room.checkout(remote.commit);
  // A builder's attribute file must not be able to hide its own diff.
  await room.write([
    { path: 'src/.gitattributes', content: '* -diff\n' },
    { path: 'src/total.ts', content: change },
  ]);
  const commit = await room.commit('Change');
  return { remote, workDir, repo, room, commit };
}

type Changed = Awaited<ReturnType<typeof changedRoom>>;

async function reviewEvidence({ remote, workDir, room, commit }: Changed) {
  const evidence = new MemoryEvidence();
  const tree = await room.treeOf(commit);
  const patch = { base: remote.commit, commit, tree, patchId: 'p1', worker: 'codex' };
  await evidence.add('patch', patch);
  await evidence.add('plan', { summary: 'Raise the total', steps: ['Edit'], paths: ['src'] });
  const url = path.join(workDir, 'pr');
  await evidence.add('pull-request', {
    number: 7,
    url,
    headCommit: commit,
    base: remote.commit,
    patchId: 'p1',
  });
  return { evidence, patch };
}

function commentHost(remoteUrl: string, comments: string[]): CodeHost {
  const unused = () => Promise.reject(new Error('The review only comments'));
  return {
    remoteUrl,
    parentCommit: unused,
    openPullRequest: unused,
    getPullRequest: unused,
    merge: unused,
    reviews: unused,
    comment: async (number, text) => void comments.push(`#${number} ${text}`),
  };
}
