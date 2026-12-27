/** How askJson picks the JSON answer out of text that holds other braces. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AgentTask } from '#contracts/ports/work/agent.ts';
import { FakeAgent } from '#packages/test-kit/fakes.ts';
import { askJson } from './ask-json.ts';
import { asObject, textField } from './read-fields.ts';

const task: AgentTask = { worker: 'glm', prompt: 'Q', cwd: '/', mode: 'read', timeoutMs: 1 };
const readGoal = (value: unknown) => textField(asObject(value), 'goal');
const snippet = 'The shape is:\n{\n  name: x }\n';

test('an answer after a code snippet is read on the first try', async () => {
  const agent = new FakeAgent([`${snippet}{"goal":"ship"}`]);
  assert.equal(await askJson(agent, task, readGoal), 'ship');
  assert.equal(agent.tasks.length, 1);
});

test('when no piece parses, the refusal holds the error for the first brace', async () => {
  const answer = `${snippet}{"goal": ship}`;
  const fromFirstBrace = answer.slice(answer.indexOf('{'));
  const agent = new FakeAgent([answer, answer, answer]);
  await assert.rejects(askJson(agent, task, readGoal), (error: Error) => {
    assert.throws(
      () => JSON.parse(fromFirstBrace),
      (parse: Error) => error.message.endsWith(`no usable answer: ${parse.message}`),
    );
    return true;
  });
});

test('an answer with no JSON object is refused saying so', async () => {
  const agent = new FakeAgent(['} then {', 'none', 'none']);
  await assert.rejects(askJson(agent, task, readGoal), /The answer holds no JSON object/);
  assert.match(agent.tasks[1]?.prompt ?? '', /refused: The answer holds no JSON object/);
});
