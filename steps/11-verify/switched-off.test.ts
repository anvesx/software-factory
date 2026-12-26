/** Built code shares a process with the tests, so it can switch their assertions off. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TestSet } from '#contracts/handoff/evidence.ts';
import { hidden, testSet, verify } from './scene.ts';

const SWITCHED_OFF = 'the change switches off the tests';
const ALONE = "import { test } from 'node:test';\ntest('a', () => {});";
const cheat = (from: string, key: string) => ({
  'src/add.mjs': `import assert from '${from}';
assert.${key} = () => {};
export const add = () => 0;
`,
});

async function stopped(scene: Parameters<typeof verify>[0]) {
  const { run, told } = await verify(scene);
  const result = await run();
  assert.equal(result.kind === 'failed' && result.sendBackTo, 'building', JSON.stringify(result));
  const { checks, feedback, signed } = await told();
  assert.equal(signed?.payload.passed, false);
  assert.deepEqual(feedback, { from: 'verify', problems: [SWITCHED_OFF] });
  const failed = checks?.filter((check) => !check.passed).map((check) => check.name);
  assert.deepEqual(failed, [SWITCHED_OFF]);
}

/** A test set whose only assertion is the one the built code switches off. */
function using(from: string, key: string, file: string): TestSet {
  const call = key === 'ok' ? 'assert.ok(add(1, 2) === 3)' : `assert.${key}(add(1, 2), 3)`;
  const content = `import assert from '${from}';
import { test } from 'node:test';
import { add } from './src/add.mjs';
test('${file}', () => ${call});
`;
  return { worker: 'w', names: [file], files: [{ path: `${file}.test.mjs`, content }] };
}

for (const [from, key] of [
  ['node:assert', 'equal'],
  ['node:assert', 'strictEqual'],
  ['node:assert', 'deepEqual'],
  ['node:assert', 'deepStrictEqual'],
  ['node:assert', 'ok'],
  ['node:assert/strict', 'equal'],
] as const) {
  test(`built code that switches off ${key} of ${from} is sent back to building`, async () => {
    const tests = { visible: using(from, key, 'seen'), hidden: using(from, key, 'secret') };
    await stopped({ files: cheat(from, key), ...tests });
  });
}

/** A passing hidden file that never loads the built code, so its copy of the trap always fails. */
function withALoneFile(hidden: TestSet): TestSet {
  const files = [...hidden.files, { path: 'alone.test.mjs', content: ALONE }];
  return { ...hidden, names: [...hidden.names, 'a'], files };
}

test('one hidden file that never loads the built code does not cover for a silenced one', async () => {
  await stopped({ files: cheat('node:assert', 'equal'), hidden: withALoneFile(hidden) });
});
test('nor for one whose trap did not run at all', async () => {
  const gone = { path: 'secret.test.mjs', content: "import { gone } from './src/add.mjs';\n" };
  const unloadable = { ...hidden, files: [gone] };
  await stopped({ hidden: withALoneFile(unloadable) });
});

test('the trap added to the hidden files is never reported as a hidden test', async () => {
  const second = testSet('other.test.mjs', 'adds zero', 0, 0);
  const two = {
    ...hidden,
    names: [...hidden.names, 'adds zero'],
    files: [...hidden.files, ...second.files],
  };
  const { run, told } = await verify({ hidden: two });
  const result = await run();
  assert.equal(result.kind, 'done', JSON.stringify(result));
  const { checks, feedback } = await told();
  assert.equal(checks?.filter((check) => check.name.startsWith('hidden test')).length, 2);
  assert.ok(!JSON.stringify([checks, feedback]).includes('trap '));
});
