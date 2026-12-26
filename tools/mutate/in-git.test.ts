// Tested code may ask git which version it is, so the tool's copy must be a git repo too.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sample } from './sample.ts';

test('tests that ask git for the version pass in the copy', async (t) => {
  const repo = sample(t, {
    'src/yes.ts': `export const yes = () => true;\n`,
    'src/yes.test.ts': `import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { yes } from './yes.ts';
test('yes, at a version, with nothing changed', () => {
  assert.match(execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }), /^\\w+/);
  assert.equal(yes(), true);
});
`,
  });
  const { code, output } = await repo.start('src/yes.ts').done;
  assert.equal(code, 0, output);
  assert.match(output, /1 noticed, 0 not noticed/);
});
