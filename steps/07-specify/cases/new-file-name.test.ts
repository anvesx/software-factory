/** What a test writer is told about a path that is taken: in the prompt, and when it is refused. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sampleTicket } from '#packages/test-kit/samples.ts';
import { hiddenAnswer, setup, visibleAnswer } from '../fixtures.ts';
import { copiesPrompt } from '../prompts.ts';

const REFUSAL =
  'src/old.test.mjs already exists. Do not change that file. ' +
  'Put the tests in a new file with a different name that says what they test.';
const RULE =
  /a path listed in repo-files is taken, and new tests for a file that already has a test file go in a new file with a different name\./;

test('a writer told that its file exists can answer with a new name', async () => {
  const taken = visibleAnswer('0.3', 'src/old.test.mjs');
  const { run, agent } = await setup([taken, visibleAnswer(), hiddenAnswer]);
  assert.equal((await run()).kind, 'done');
  assert.ok(agent.tasks[1]?.prompt.includes(REFUSAL));
});

test('only the writers of new test files are told that a listed path is taken', async () => {
  const { run, agent } = await setup([visibleAnswer(), hiddenAnswer]);
  assert.equal((await run()).kind, 'done');
  assert.equal(agent.tasks.length, 2);
  for (const task of agent.tasks) assert.match(task.prompt, RULE);
  const copies = copiesPrompt({ ticket: sampleTicket(), repoFiles: ['src/old.test.mjs'] });
  assert.doesNotMatch(copies, /is taken|different name/);
});
