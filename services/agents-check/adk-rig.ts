import { mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { adkAgent } from '#connectors/builder/adk/adk-agent.ts';
import { localLock } from '#connectors/sandbox/local-lock/lock.ts';
import { memorySpending } from '#services/model-door/cap/spending-rig.ts';
import type { Part } from './adk-google.ts';
import { startGoogle } from './adk-google.ts';

const models = {
  'gemini-flash': 'gemini-3.5-flash',
  'gemini-pro': 'gemini-3.1-pro-preview',
  'gemini-checker': 'gemini-3.5-flash-lite',
};
export const say = (text: string): Part[] => [{ text }];
export const call = (name: string, args: Part): Part[] => [{ functionCall: { name, args } }];

export async function start(
  t: TestContext,
  reply: (results: number) => Part[],
  spending = memorySpending(),
) {
  const outside = await realpath(await mkdtemp(path.join(tmpdir(), 'adk-test-')));
  t.after(() => rm(outside, { recursive: true, force: true }));
  await writeFile(path.join(outside, 'secret.txt'), 'TOP-SECRET');
  const cwd = await realpath(await mkdtemp(path.join(outside, 'work-')));
  await writeFile(path.join(cwd, 'note.txt'), 'the answer is 42');
  await symlink('../secret.txt', path.join(cwd, 'link.txt'));
  const { doorPort, asked } = await startGoogle(t, reply, spending);
  const sandbox = localLock({ doorPort, homeDir: outside, privateDirs: [] });
  const agent = adkAgent({ sandbox, doorPort, models, now: Date.now });
  const ask = (worker: 'gemini-flash' | 'gemini-pro' = 'gemini-flash') =>
    agent.ask({ worker, prompt: 'What is the answer?', cwd, mode: 'read', timeoutMs: 60_000 });
  return { ask, asked };
}
