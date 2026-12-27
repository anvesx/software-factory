/** The repo's own lint and type check must accept new tests before they count. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import type { Ticket } from '#contracts/ports/work/ticket-source.ts';
import { answer, file, hiddenAnswer, SOURCE, setup, visibleAnswer } from '../fixtures.ts';

const ROUNDED = 'export const total = (a, b) => Math.round((a + b) * 100) / 100;\n';
const TYPES: Ticket['type'][] = ['bug-fix', 'small-feature', 'test-backfill'];
const sh = (script: string) => ['sh', '-c', script, 'check'];
const copy = answer('ignored', [{ path: 'src/total.mjs', content: SOURCE }]);

// Backfill needs fixed code, and its second writer returns broken copies instead of tests.
async function make(type: Ticket['type'], checks: Partial<RepoProfile>, answers?: string[]) {
  const backfill = type === 'test-backfill';
  const given = answers ?? [visibleAnswer(), backfill ? copy : hiddenAnswer];
  const made = await setup(given, { type }, backfill ? ROUNDED : SOURCE, checks);
  const result = await made.run();
  return { ...made, reason: result.kind === 'failed' ? result.reason : result.kind };
}
const thrice = (value: string) => [value, value, value];

test('tests that lint rejects are refused, and the writer is told why', async () => {
  const lintFiles = sh('echo unused import; exit 1');
  for (const type of TYPES) {
    // Lint must speak before the tests run: on today's code this answer would also be refused.
    const bad = thrice(visibleAnswer(type === 'test-backfill' ? '1' : '0.1 + 0.2'));
    const { reason, agent, context } = await make(type, { lintFiles }, bad);
    assert.match(reason, /The lint check failed:\nunused import/);
    assert.match(agent.tasks[1]?.prompt ?? '', /unused import/);
    assert.equal(await context.evidence.latest('visible-tests'), null);
  }
});

test('lint gets the paths of the new files at the end, and only those', async () => {
  const files = ['src/a.test.mjs', 'src/b.test.mjs'].map((path) =>
    file(path, path[4] ?? '', '0.3'),
  );
  const two = thrice(answer(['a', 'b'], files));
  const { reason } = await make('bug-fix', { lintFiles: sh('echo "[$*]"; exit 1') }, two);
  assert.match(reason, /\[src\/a\.test\.mjs src\/b\.test\.mjs\]/);
});

test('lint sees the tidied files', async () => {
  const lintFiles = sh('for f; do grep -q "// tidied" "$f" || exit 1; done');
  assert.equal((await make('bug-fix', { lintFiles })).reason, 'done');
});

test('a type error refuses the tests of a bug-fix and a test-backfill', async () => {
  const typeCheck = sh('echo TS6196 declared but never used; exit 2');
  for (const type of ['bug-fix', 'test-backfill'] as const) {
    const { reason } = await make(type, { typeCheck }, thrice(visibleAnswer()));
    assert.match(reason, /The type check failed:\nTS6196 declared but never used/);
  }
});

test('the types of a small-feature test are not checked', async () => {
  assert.equal((await make('small-feature', { typeCheck: ['false'] })).reason, 'done');
});

test('a hidden set that fails lint is refused without asking the visible writer again', async () => {
  const lintFiles = sh('case "$*" in *hidden*) echo HIDDENBAD; exit 1;; esac');
  const answers = [visibleAnswer(), ...thrice(hiddenAnswer)];
  const { reason, agent } = await make('bug-fix', { lintFiles }, answers);
  assert.match(reason, /HIDDENBAD/);
  const asked = agent.tasks.map((task) => task.worker);
  assert.deepEqual(asked, ['sonnet', 'codex', 'codex', 'codex']);
});

test('broken copies are neither linted nor type-checked', async () => {
  // Fails only while a broken copy is in the room.
  const check = sh('! grep -q "a + b;" src/total.mjs');
  const checks = { lintFiles: check, typeCheck: check };
  assert.equal((await make('test-backfill', checks)).reason, 'done');
});
