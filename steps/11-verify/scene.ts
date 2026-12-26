/** A real remote, a build room with one change in it, and the evidence earlier steps would leave. */
import type { TestSet } from '#contracts/handoff/evidence.ts';
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import { patchId } from '#packages/git-room/patch.ts';
import { openRunRoom, startBuild } from '#packages/run-rooms/run-rooms.ts';
import { FakeSigner, MemoryEvidence } from '#packages/test-kit/fakes.ts';
import { openSandbox } from '#packages/test-kit/open-sandbox.ts';
import { makeRemote, tempDir } from '#packages/test-kit/repo.ts';
import { sampleContext, sampleRepo, sampleTicket } from '#packages/test-kit/samples.ts';
import { verifyStep } from './verify.ts';

export const RIGHT = 'export const add = (a, b) => a + b;\n';

export function testSet(file: string, name: string, a: number, b: number): TestSet {
  const content = `import assert from 'node:assert';
import { test } from 'node:test';
import { add } from './src/add.mjs';
test('${name}', () => assert.equal(add(${a}, ${b}), ${a + b}));
`;
  return { worker: 'w', names: [name], files: [{ path: file, content }] };
}

export const visible = testSet('add.test.mjs', 'adds two numbers', 1, 2);
export const hidden = testSet('secret.test.mjs', 'adds negatives', -4, -5);

type Scene = {
  files?: Record<string, string>;
  visible?: TestSet;
  hidden?: TestSet;
  repo?: Partial<RepoProfile>;
  backfill?: boolean;
};

export async function verify(scene: Scene = {}) {
  const base = scene.backfill ? RIGHT : 'export const add = () => 0;\n';
  const { url, commit } = await makeRemote({ 'src/add.mjs': base });
  const workDir = await tempDir();
  const repo = sampleRepo({ remoteUrl: url, ...scene.repo });
  const tests = scene.visible ?? visible;
  const room = await openRunRoom({ workDir, runId: 'run-1', name: 'build', remoteUrl: url });
  await startBuild(room, commit, tests.files);
  const files = scene.files ?? (scene.backfill ? {} : { 'src/add.mjs': RIGHT });
  await room.write(Object.entries(files).map(([path, content]) => ({ path, content })));
  const built = await room.commit('Build');

  const evidence = new MemoryEvidence();
  await evidence.add('plan', { summary: 'Add', steps: ['Add'], paths: ['src'] });
  await evidence.add('visible-tests', tests);
  await evidence.add('hidden-tests', scene.hidden ?? hidden);
  const tree = await room.treeOf(built);
  const id = await patchId(room, commit, built);
  await evidence.add('patch', { base: commit, commit: built, tree, patchId: id, worker: 'w' });

  const sandbox = openSandbox();
  const signer = new FakeSigner();
  const type = scene.backfill ? 'test-backfill' : 'small-feature';
  const context = sampleContext({ repo, evidence, ticket: sampleTicket({ type }) });
  const run = () => verifyStep({ sandbox, signer, workDir })(context);
  const told = async () => ({
    checks: await evidence.latest('checks'),
    feedback: await evidence.latest('feedback'),
    signed: await evidence.latest('verify-result'),
  });
  return { run, told, evidence, signer, sandbox };
}
