/** The command each worker gets and the room it runs in. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { agentCli, commandFor } from './agent-cli.ts';
import { ask, printing, running, stateDirs, task } from './fixtures.ts';

test('each worker gets its own command and model name', () => {
  const kiro = (model: string) => ({
    command: 'kiro-cli',
    args: ['chat', '--no-interactive', '--trust-all-tools', '--model', model, 'p'],
  });
  assert.deepEqual(commandFor('opus', 'p'), kiro('claude-opus-5.5'));
  assert.deepEqual(commandFor('sonnet', 'p'), kiro('claude-sonnet-5.6'));
  assert.deepEqual(commandFor('glm', 'p'), kiro('glm-5'));
  assert.deepEqual(commandFor('qwen', 'p'), kiro('qwen3-coder-next'));
  assert.deepEqual(commandFor('codex', 'p'), {
    command: 'codex',
    args: 'exec -m gpt-5.6-terra --skip-git-repo-check -s danger-full-access p'.split(' '),
  });
  assert.deepEqual(commandFor('gemini', 'p'), {
    command: 'agy',
    args: '-p p --model gemini-3.8-flash-medium --mode accept-edits --print-timeout 600s'.split(
      ' ',
    ),
  });
});

test('cwd is writable in edit mode only, and only the model door is open', async () => {
  const sandbox = printing('ok');
  await ask(sandbox, { worker: 'gemini', mode: 'read' });
  await ask(sandbox, { worker: 'gemini', mode: 'edit' });
  assert.deepEqual(
    sandbox.commands.map((c) => [c.writable, c.network, c.cwd, c.timeoutMs]),
    [
      [['/agy'], 'model-door', '/tmp', 5000],
      [['/agy', '/tmp'], 'model-door', '/tmp', 5000],
    ],
  );
});

test('the answer says which worker gave it and how long it took', async () => {
  const times = [100, 350];
  const agent = agentCli({ sandbox: printing('ok\n'), stateDirs, now: () => times.shift() ?? 0 });
  const answer = await agent.ask({ ...task, worker: 'gemini' });
  assert.deepEqual(answer, { text: 'ok', worker: 'gemini', tookMs: 250 });
});

test('a prompt with quotes, $HOME and new lines arrives unchanged', async () => {
  const prompt = `say "a" and 'b'\n$HOME \`id\` ; rm -rf x\n\n\\end`;
  const echo = running('process.stdout.write(JSON.stringify(process.argv.at(-1)))');
  assert.equal((await ask(echo, { prompt })).text, JSON.stringify(prompt));
});
