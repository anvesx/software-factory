/** Opt-in, costs money: each real Gemini worker does one small job through the real lock and door. */
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { localLock } from '#connectors/sandbox/local-lock/lock.ts';
import type { Worker } from '#contracts/ports/work/agent.ts';
import { memorySpending } from '#services/model-door/cap/spending-rig.ts';
import { factoryEnv } from '../env/factory-env.ts';
import { settings } from '../env/settings.ts';
import { openDoors } from '../worlds/doors.ts';
import { makeAgent } from './agents.ts';

const skip = process.env.FACTORY_LIVE !== '1';

async function ask(t: test.TestContext, worker: Worker, mode: 'read' | 'edit', prompt: string) {
  const chosen = { ...settings(), doorPort: 0 };
  const accounts = await factoryEnv(chosen.envFile);
  const doors = await openDoors(chosen, { ...accounts, spending: memorySpending(1_000_000) }, {});
  const cwd = await mkdtemp(path.join(tmpdir(), 'factory-live-'));
  t.after(async () => {
    await doors.close();
    await rm(cwd, { recursive: true, force: true });
  });
  await writeFile(path.join(cwd, 'word.txt'), 'pelican\n');
  const doorPort = doors.modelPort;
  const sandbox = localLock({ doorPort, homeDir: homedir(), privateDirs: [] });
  const agent = makeAgent({ settings: chosen, models: accounts.models, sandbox, doorPort });
  const answer = await agent.ask({ worker, prompt, cwd, mode, timeoutMs: 180_000 });
  return { cwd, answer };
}

test('live: Gemini Pro reads a file through ADK', { skip, timeout: 200_000 }, async (t) => {
  const prompt = 'Read word.txt and answer with the word it holds.';
  const { answer } = await ask(t, 'gemini-pro', 'read', prompt);
  assert.match(answer.text, /pelican/i);
});

for (const worker of ['gemini-flash', 'gemini-pro'] as const) {
  const name = `live: ${worker} writes a file through Antigravity`;
  test(name, { skip, timeout: 200_000 }, async (t) => {
    const prompt = 'Create a file named a.txt in the current folder, holding the word ok.';
    const { cwd } = await ask(t, worker, 'edit', prompt);
    assert.match(await readFile(path.join(cwd, 'a.txt'), 'utf8'), /ok/);
  });
}
