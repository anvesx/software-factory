/** Every way a worker can give no answer. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Worker } from '#contracts/ports/work/agent.ts';
import { ask, footer, noise, printing, running } from './fixtures.ts';

const failsWith = (name: Worker, reason: RegExp) => ({
  name: 'AgentFailed',
  message: new RegExp(`^${name} failed: ${reason.source}`, 's'),
});

test('a failing exit throws with the last 500 characters of output', async () => {
  const script = `process.stdout.write('HEAD' + 'x'.repeat(496) + 'TAIL'); process.exitCode = 3`;
  await assert.rejects(ask(running(script), { worker: 'glm' }), (error: Error) => {
    assert.equal(error.message, `glm failed: exit 3: ${'x'.repeat(496)}TAIL`);
    return error.name === 'AgentFailed';
  });
});

test('a time-out throws', async () => {
  const slow = running('setTimeout(() => {}, 60000)');
  await assert.rejects(
    ask(slow, { worker: 'qwen', timeoutMs: 200 }),
    failsWith('qwen', /timed out/),
  );
});

test('an empty answer throws', async () => {
  const empty = `process.stdout.write(${JSON.stringify(`${noise}> ${footer}`)})`;
  await assert.rejects(ask(running(empty)), failsWith('sonnet', /empty answer/));
});

test('Codex output with no message in it throws', async () => {
  await assert.rejects(
    ask(printing('OpenAI Codex\n--------\n'), { worker: 'codex' }),
    failsWith('codex', /empty answer/),
  );
});
