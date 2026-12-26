// Shows that slow tests are waited for: the time limit is learned from the unbroken code.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sample } from './sample.ts';

const SLOW_TEST = `import assert from 'node:assert/strict';
import { test } from 'node:test';
import { on } from './on.ts';
test('on', async () => {
  await new Promise((resolve) => setTimeout(resolve, 2000));
  assert.equal(on, true);
});
`;

test('tests that take longer than --min-seconds still count', async (t) => {
  const repo = sample(t, {
    'src/on.ts': 'export const on = true;\n',
    'src/on.test.ts': SLOW_TEST,
  });
  const { code, output } = await repo.start('--min-seconds', '1', 'src/on.ts').done;
  assert.equal(code, 0, output);
  assert.match(output, /1 noticed, 0 not noticed, 1 in total/);
});
