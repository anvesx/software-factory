/** What the editing agent asks of the sandbox, and how it reports a worker that fails. */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { AgentFailed } from '#contracts/ports/work/agent.ts';
import { agentWith, good, task } from './antigravity-rig.ts';

test('the last line is the answer, whatever came before it', async () => {
  const { agent } = agentWith(good);
  assert.deepEqual(await agent.ask(task), { text: 'hi', worker: 'gemini-flash', tookMs: 0 });
});

test('it may write to the task folder and its own state folder, which is deleted', async () => {
  const { agent, commands } = agentWith(good);
  await Promise.all([agent.ask(task), agent.ask(task)]);
  const folders = commands.map((command) => command.writable[1] ?? '');
  assert.equal(new Set(folders).size, 2);
  for (const command of commands) {
    assert.equal(command.network, 'model-door');
    assert.equal(command.cwd, '/work');
    assert.equal(command.timeoutMs, 5_000);
    assert.ok(command.args.includes(`HOME=${command.writable[1]}`));
    assert.ok(command.args.includes('/venv/python'));
    assert.ok(!command.args.includes('read it'), 'the prompt must not show in the process list');
  }
  assert.deepEqual(folders.filter(existsSync), []);
});

test('it refuses to only read, and refuses a worker that is not one of its models', async () => {
  const { agent, commands } = agentWith(good);
  await assert.rejects(agent.ask({ ...task, mode: 'read' }), AgentFailed);
  await assert.rejects(agent.ask({ ...task, worker: 'opus' }), AgentFailed);
  assert.equal(commands.length, 0);
});
