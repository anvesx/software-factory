/** What the writer of new tests is told when its tests are refused. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answer, hiddenAnswer, setup, visibleAnswer } from '../fixtures.ts';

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

test('tests that all pass are refused without runner output', async () => {
  const { reason } = await refusalOf(visibleAnswer('0.1 + 0.2'));
  assert.match(reason, /At least one test must fail on today’s code\. Got rounds: passed$/);
});

test('a new test that crashes is refused with the crash message', async () => {
  const content = `import { test } from 'node:test';\ntest('rounds', () => null.total);\n`;
  const crash = answer('rounds', [{ path: 'src/a.test.mjs', content }]);
  const { reason, prompt } = await refusalOf(crash);
  const words = /fail on an assertion[\s\S]*Crashed: rounds\n[\s\S]*Cannot read properties of null/;
  assert.match(reason, words);
  assert.match(prompt, words);
});

test('both writers are told that a test must fail on an assertion', async () => {
  const { run, agent } = await setup([visibleAnswer(), hiddenAnswer]);
  assert.equal((await run()).kind, 'done');
  for (const task of agent.tasks) {
    assert.match(task.prompt, /fail on an assertion, not on a crash.*assert first that it exists/);
  }
});
