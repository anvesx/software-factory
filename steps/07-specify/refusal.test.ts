/** What the writer of new tests is told when its tests are refused. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answer, setup, visibleAnswer } from './fixtures.ts';

async function refusalOf(first: string) {
  const { run, agent } = await setup([first, first, first]);
  const result = await run();
  const reason = result.kind === 'failed' ? result.reason : result.kind;
  return { reason, prompt: agent.tasks[1]?.prompt ?? '' };
}

const unloadable = (before = '') => {
  const content = `${before}import './missing.mjs';\n`;
  return answer('rounds', [{ path: 'src/a.test.mjs', content }]);
};

test('a test file that does not load is refused with the runner’s own words', async () => {
  const { reason, prompt } = await refusalOf(unloadable());
  const words = /rounds: not-run[\s\S]*Cannot find module '[^']*missing\.mjs'/;
  assert.match(reason, words);
  assert.match(prompt, words);
});

test('only the last 2,000 characters of the runner’s output are shown', async () => {
  const early = `process.stderr.write('EARLY' + '.'.repeat(3000) + '\\n');\n`;
  // A static import would fail before anything could be printed.
  const content = `${early}await import('./missing.mjs');\n`;
  const long = answer('rounds', [{ path: 'src/a.test.mjs', content }]);
  const { reason } = await refusalOf(long);
  const output = reason.slice(reason.indexOf('rounds: not-run\n') + 'rounds: not-run\n'.length);
  assert.equal(output.length, 2000);
  assert.doesNotMatch(reason, /EARLY/);
});

test('tests that ran with the wrong result are refused without runner output', async () => {
  const { reason } = await refusalOf(visibleAnswer('0.1 + 0.2'));
  assert.match(reason, /Got rounds: passed$/);
});
