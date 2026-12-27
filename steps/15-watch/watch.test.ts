/** The watch step, run on real git rooms and a real test runner. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CodeHost } from '#contracts/ports/work/code-host.ts';
import type { TicketSource } from '#contracts/ports/work/ticket-source.ts';
import { FakeSandbox, MemoryEvidence } from '#packages/test-kit/fakes.ts';
import { openSandbox } from '#packages/test-kit/open-sandbox.ts';
import { makeRemote, tempDir } from '#packages/test-kit/repo.ts';
import { sampleContext, sampleRepo } from '#packages/test-kit/samples.ts';
import { watchStep } from './watch.ts';

const testFile = (name: string, ok = true) =>
  `import { test } from 'node:test';\ntest('${name}', () => { if (!${ok}) throw new Error('boom'); });\n`;
async function watch(files: Record<string, string>, setup = ['true'], sandbox = openSandbox()) {
  const { url, commit } = await makeRemote(files);
  const comments: string[] = [];
  const add = (line: string) => void comments.push(line);
  const codeHost = {
    comment: async (n: number, text: string) => add(`pr ${n}: ${text}`),
  } as Partial<CodeHost> as CodeHost;
  const tickets = {
    comment: async (id: string, _: string, text: string) => add(`ticket ${id}: ${text}`),
  } as Partial<TicketSource> as TicketSource;
  const evidence = new MemoryEvidence();
  await evidence.add('merge', { commit });
  const pull = { number: 7, url: 'u', headCommit: commit, base: commit, patchId: 'p' };
  await evidence.add('pull-request', pull);
  const visible = { path: 'a.test.mjs', content: testFile('adds') };
  await evidence.add('visible-tests', { worker: 'w', files: [visible], names: ['adds'] });
  const step = watchStep({ sandbox, codeHost, tickets, workDir: await tempDir() });
  const context = sampleContext({ repo: sampleRepo({ remoteUrl: url, setup }), evidence });
  return { result: await step(context), comments };
}
function assertBothName(comments: string[], command: RegExp) {
  const places = comments.map((each) => each.slice(0, each.indexOf(':')));
  assert.deepEqual(places, ['ticket V1-900', 'pr 7']);
  for (const each of comments) assert.match(each, command);
}

test('a healthy main closes the run', async () => {
  const { result, comments } = await watch({ 'a.test.mjs': testFile('adds') });
  assert.equal(result.kind, 'done');
  assert.deepEqual(comments, []);
});

test('a broken main fails the run, and both comments name the command', async () => {
  const files = { 'a.test.mjs': testFile('adds'), 'b.test.mjs': testFile('other', false) };
  const { result, comments } = await watch(files);
  assert.equal(result.kind, 'failed');
  assertBothName(comments, /`node --test`[\s\S]*boom/);
});

test('a full check that passes on the third try counts as healthy', async () => {
  let checks = 0;
  const flaky = new FakeSandbox(({ args }) => {
    const full = args.join(' ') === '--test';
    if (full) checks += 1;
    return { exitCode: !full || checks === 3 ? 0 : 1, output: 'ok 1 - adds', timedOut: false };
  });
  const { result } = await watch({ 'a.test.mjs': testFile('adds') }, ['true'], flaky);
  assert.equal(result.kind, 'done');
});

test('a visible test that vanished from main fails the run', async () => {
  const { result, comments } = await watch({ 'a.test.mjs': testFile('renamed') });
  assert.equal(result.kind, 'failed');
  assertBothName(comments, /adds\nCommand: `node --test --test-reporter=tap`/);
});

test('a failing setup needs access and comments nowhere', async () => {
  const { result, comments } = await watch({ 'a.test.mjs': testFile('adds') }, ['false']);
  assert.equal(result.kind, 'needs-access');
  assert.deepEqual(comments, []);
});

test('a run with no merge record is refused', async () => {
  const deps = { sandbox: openSandbox(), codeHost: {} as CodeHost, tickets: {} as TicketSource };
  const step = watchStep({ ...deps, workDir: await tempDir() });
  await assert.rejects(step(sampleContext()), /merge/);
});
