/** A real remote, a build room with the agent's commits, and the signed records that prove them. */
import type { Plan } from '#contracts/handoff/evidence.ts';
import type { CodeHost } from '#contracts/ports/work/code-host.ts';
import { planHash } from '#packages/fingerprint/hashes.ts';
import { git } from '#packages/git-room/git.ts';
import { openRunRoom } from '#packages/run-rooms/run-rooms.ts';
import { FakeSigner, MemoryEvidence } from '#packages/test-kit/fakes.ts';
import { makeRemote, tempDir } from '#packages/test-kit/repo.ts';
import { sampleContext, sampleRepo, sampleRun, sampleTicket } from '#packages/test-kit/samples.ts';
import { openPrStep } from './open-pr.ts';
import { TestHost } from './test-host.ts';

export async function setUp(title = 'Fix the total', onCommit: () => void = () => {}) {
  const remote = await makeRemote({ 'src/total.ts': 'old\n' });
  const workDir = await tempDir();
  const signer = new FakeSigner();
  const evidence = new MemoryEvidence();
  const host = new TestHost(remote.url);
  let time = Date.parse('2026-01-01T00:00:00Z');
  const now = () => {
    onCommit();
    time += 1000;
    return new Date(time);
  };
  const step = openPrStep({ codeHost: host as unknown as CodeHost, signer, workDir, now });
  const context = sampleContext({
    run: sampleRun(),
    ticket: sampleTicket({ title }),
    repo: sampleRepo({ remoteUrl: remote.url }),
    evidence,
  });
  const where = { workDir, runId: 'run-1', name: 'build', remoteUrl: remote.url } as const;
  const room = await openRunRoom(where);

  async function patch(content: string, path = 'src/total.ts') {
    await room.checkout(remote.commit);
    await room.write([{ path, content: 'draft\n' }]);
    await room.commit('agent draft');
    await room.write([{ path, content }]);
    const commit = await room.commit('agent secret message');
    const tree = await room.treeOf(commit);
    const made = { base: remote.commit, commit, tree, patchId: content, worker: 'codex' };
    await evidence.add('patch', made);
    return made;
  }
  async function verify(tree: string, passed = true, base = remote.commit) {
    const result = { runId: 'run-1', base, tree, passed };
    await evidence.add('verify-result', await signer.sign(result));
  }
  async function approve(
    plan: Plan = { summary: 'Round the total', steps: ['Round'], paths: ['src'] },
  ) {
    await evidence.add('plan', plan);
    await evidence.add('visible-tests', { worker: 'glm', files: [], names: ['adds'] });
    await evidence.add('hidden-tests', { worker: 'glm', files: [], names: ['adds more'] });
    const hash = (await planHash(evidence)) ?? '';
    const approval = { runId: 'run-1', approver: 'ana', planHash: hash };
    await evidence.add('plan-approval', await signer.sign(approval));
    return hash;
  }
  const onRemote = (...args: string[]) => git(['--git-dir', remote.url, ...args]);
  const branches = async () => (await onRemote('branch', '--format=%(refname:short)')).trim();
  return {
    remote,
    workDir,
    evidence,
    host,
    step,
    context,
    patch,
    verify,
    approve,
    onRemote,
    branches,
  };
}
