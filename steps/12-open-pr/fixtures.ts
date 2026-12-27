/** A real remote, a build room with the agent's commits, and the signed records that prove them. */
import type { CodeHost } from '#contracts/ports/work/code-host.ts';
import { git } from '#packages/git-room/git.ts';
import { openRunRoom } from '#packages/run-rooms/run-rooms.ts';
import { FakeSigner, MemoryEvidence } from '#packages/test-kit/fakes.ts';
import { makeRemote, tempDir } from '#packages/test-kit/repo.ts';
import { sampleContext, sampleRepo, sampleRun, sampleTicket } from '#packages/test-kit/samples.ts';
import { fixtureActions } from './fixture-actions.ts';
import { openPrStep } from './open-pr.ts';
import { TestHost } from './test-host.ts';

export async function setUp(title = 'Fix the total', onCommit: () => void = doNotObserveCommit) {
  const scene = await openFixture(title, onCommit);
  const onRemote = (...args: string[]) => git(['--git-dir', scene.remote.url, ...args]);
  const branches = async () => (await onRemote('branch', '--format=%(refname:short)')).trim();
  return { ...scene, ...fixtureActions(scene), onRemote, branches };
}

function doNotObserveCommit() {
  // Most tests do not need to act while the clean commit is made.
}

async function openFixture(title: string, onCommit: () => void) {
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
  return { remote, workDir, signer, evidence, host, step, context, room };
}

export type Fixture = Awaited<ReturnType<typeof openFixture>>;
