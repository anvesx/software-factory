/** A run that is ready to merge: a real remote, a real build room and signed approvals. */
import type { EvidenceKind, Patch, TestSet } from '#contracts/handoff/evidence.ts';
import type { TicketSource } from '#contracts/ports/work/ticket-source.ts';
import { planHash } from '#packages/fingerprint/hashes.ts';
import { patchId } from '#packages/git-room/patch.ts';
import { GitRoom } from '#packages/git-room/room.ts';
import { openRunRoom, startBuild } from '#packages/run-rooms/run-rooms.ts';
import { FakeSigner, MemoryEvidence } from '#packages/test-kit/fakes.ts';
import { makeRemote, tempDir } from '#packages/test-kit/repo.ts';
import { sampleContext, sampleRepo } from '#packages/test-kit/samples.ts';
import { BRANCH, testCodeHost } from './test-code-host.ts';

export const LINES = 'one\ntwo\nthree\nfour\nfive\nsix\nseven\neight\nnine\n';
const visible: TestSet = { worker: 'glm', files: [{ path: 'a.test', content: 't' }], names: ['t'] };

export async function world(omit?: EvidenceKind) {
  const { url } = await makeRemote({ 'a.txt': LINES });
  const host = testCodeHost(url);
  const workDir = await tempDir();
  const at = { workDir, runId: 'run-1', name: 'build', remoteUrl: url } as const;
  const room = await openRunRoom(at);
  const base = await host.mainCommit();
  await startBuild(room, base, visible.files);
  await room.write([{ path: 'a.txt', content: LINES.replace('one', 'ONE') }]);
  const commit = await room.commit('Change');
  const id = await patchId(room, base, commit);
  const patch: Patch = { base, commit, tree: await room.treeOf(commit), patchId: id, worker: 'w' };
  await room.git('push', '-q', url, `${commit}:refs/heads/${BRANCH}`);

  const closed: string[] = [];
  const tickets = { close: async (ticket: string) => void closed.push(ticket) } as TicketSource;
  const signer = new FakeSigner();
  const evidence = new MemoryEvidence();
  const context = sampleContext({ repo: sampleRepo({ remoteUrl: url }), evidence });
  await evidence.add('plan', { summary: 's', steps: ['s'], paths: ['a.txt'] });
  await evidence.add('visible-tests', visible);
  await evidence.add('hidden-tests', visible);
  const hash = (await planHash(evidence)) ?? '';
  const who = { runId: 'run-1', approver: 'ana' };
  await evidence.add('plan-approval', await signer.sign({ ...who, planHash: hash }));
  await evidence.add('patch', patch);
  const passed = { runId: 'run-1', base, tree: patch.tree, passed: true };
  await evidence.add('verify-result', await signer.sign(passed));
  const pr = { number: 1, url: 'local/1', headCommit: commit, base, patchId: id };
  await evidence.add('pull-request', pr);
  await evidence.add('merge-approval', await signer.sign({ ...who, patchId: id }));
  const index = evidence.records.findIndex((record) => record.kind === omit);
  if (index >= 0) evidence.records.splice(index, 1);

  /** Someone else lands a commit on main. */
  const moveMain = async (content: string) => {
    const other = await GitRoom.open(await tempDir(), url);
    await other.checkout(await host.mainCommit());
    await other.write([{ path: 'a.txt', content }]);
    const next = await other.commit('Other work');
    await other.git('push', '-q', url, `${next}:refs/heads/main`);
    return next;
  };
  const deps = { codeHost: host, signer, tickets, workDir };
  return { deps, context, evidence, room, patch, url, closed, moveMain };
}
