/** The small repo every case starts from: one rounding bug, one older behaviour, three tests. */
import type { TestSet } from '#contracts/handoff/evidence.ts';
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import { sampleRepo } from '#packages/test-kit/samples.ts';

export const COUNT = 'export const count = (items) => items.length;\n';
export const RIGHT = `export const total = (a, b) => Math.round((a + b) * 100) / 100;\n${COUNT}`;

/** The repo's own runner configuration. It is a file in the repo, so a builder can rewrite it. */
const RUNNER = `import { spawnSync } from 'node:child_process';
const args = ['--test', '--test-reporter=tap', ...process.argv.slice(2)];
process.exit(spawnSync(process.execPath, args, { stdio: 'inherit' }).status ?? 1);
`;

export function profile(remoteUrl: string): RepoProfile {
  const runner = [process.execPath, 'runner.mjs'];
  return sampleRepo({ remoteUrl, testFiles: runner, fullCheck: runner });
}

const testSet = (path: string, name: string, call: string, expected: string): TestSet => ({
  worker: 'glm',
  names: [name],
  files: [{ path, content: testFile(name, 'total', call, expected) }],
});

const testFile = (name: string, fn: string, call: string, expected: string) =>
  `import assert from 'node:assert';
import { test } from 'node:test';
import { ${fn} } from './src/total.mjs';
test('${name}', () => assert.equal(${call}, ${expected}));
`;

export const VISIBLE = testSet('total.test.mjs', 'rounds 0.1 + 0.2', 'total(0.1, 0.2)', '0.3');
export const HIDDEN = testSet('secret.test.mjs', 'rounds 0.2 + 0.4', 'total(0.2, 0.4)', '0.6');

export const FILES = {
  'src/total.mjs': `export const total = (a, b) => a + b;\n${COUNT}`,
  'older.test.mjs': testFile('counts items', 'count', 'count([1, 2])', '2'),
  'runner.mjs': RUNNER,
};
