/** One real call, to notice when a worker's output changes shape. Costs credits, so opt in. */
import assert from 'node:assert/strict';
import { homedir, tmpdir } from 'node:os';
import { test } from 'node:test';
import { openSandbox } from '#packages/test-kit/open-sandbox.ts';
import { agentCli } from './agent-cli.ts';

const skip = process.env.FACTORY_LIVE === '1' ? false : 'set FACTORY_LIVE=1 to ask a real worker';

test('a real worker answers with one word', { skip }, async () => {
  const kiro = [`${homedir()}/.kiro`];
  const stateDirs = { opus: kiro, sonnet: kiro, glm: kiro, qwen: kiro, codex: [], gemini: [] };
  const agent = agentCli({ sandbox: openSandbox(), stateDirs, now: Date.now });
  const answer = await agent.ask({
    worker: 'glm',
    prompt: 'Reply with the single word ok and nothing else.',
    cwd: tmpdir(),
    mode: 'read',
    timeoutMs: 120_000,
  });
  assert.match(answer.text, /^ok\.?$/i);
});
