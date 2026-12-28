/** A case's remote, its build room with the approved tests, and the evidence earlier steps leave. */
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { localCodeHost } from '#connectors/code-host/local-git/code-host.ts';
import { localSigner } from '#connectors/signer/local-key/local-key.ts';
import { planHash } from '#packages/fingerprint/hashes.ts';
import { openRunRoom, startBuild } from '#packages/run-rooms/run-rooms.ts';
import { MemoryEvidence } from '#packages/test-kit/fakes.ts';
import { makeRemote } from '#packages/test-kit/repo.ts';
import { sampleContext, sampleRun, sampleTicket } from '#packages/test-kit/samples.ts';
import type { Planted } from './cases.ts';
import { FILES, HIDDEN, profile, VISIBLE } from './repo.ts';

export async function prepare(planted: Planted, root: string) {
  const remote = await makeRemote(FILES);
  const workDir = path.join(root, 'work');
  const pullsDir = path.join(root, 'pulls');
  await mkdir(pullsDir, { recursive: true });
  const codeHost = localCodeHost({ remotePath: remote.url, pullsDir, parentBranch: 'main' });
  const place = { workDir, runId: 'run-1', name: 'build', remoteUrl: codeHost.remoteUrl } as const;
  await startBuild(await openRunRoom(place), remote.commit, VISIBLE.files);

  const signer = await localSigner({ keyFile: path.join(root, 'key') });
  const evidence = new MemoryEvidence();
  await evidence.add('plan', { summary: 'Round', steps: ['Round'], paths: planted.paths });
  await evidence.add('visible-tests', VISIBLE);
  await evidence.add('hidden-tests', HIDDEN);
  const approval = { runId: 'run-1', approver: 'ana', planHash: (await planHash(evidence)) ?? '' };
  await evidence.add('plan-approval', await signer.sign(approval));

  const context = sampleContext({
    run: sampleRun({ attempt: 1 }),
    ticket: sampleTicket(),
    repo: profile(codeHost.remoteUrl),
    evidence,
  });
  return { remote, workDir, codeHost, signer, context };
}
