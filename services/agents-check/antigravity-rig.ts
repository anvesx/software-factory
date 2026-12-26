/** Test set-up: the real SDK in the real lock, answered by the stand-in for Gemini. */
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { antigravityAgent } from '#connectors/builder/antigravity/antigravity-agent.ts';
import { type Part, startFakeGemini } from '#connectors/builder/antigravity/fake-gemini.ts';
import { localLock } from '#connectors/sandbox/local-lock/lock.ts';

const python = path.resolve(import.meta.dirname, '../../.venv-antigravity/bin/python');
export const skip = existsSync(python)
  ? false
  : 'Install the SDK first: see connectors/builder/antigravity/README.md';
const models = {
  'gemini-flash': 'flash-model',
  'gemini-pro': 'pro-model',
  'gemini-checker': 'check-model',
};

/** One agent in its own empty task folder, with a secret beside it. */
export async function start(t: TestContext, plan: (cwd: string, outside: string) => Part[][]) {
  const outside = await realpath(await mkdtemp(path.join(tmpdir(), 'agy-test-')));
  t.after(() => rm(outside, { recursive: true, force: true }));
  const cwd = path.join(outside, 'work');
  await mkdir(cwd);
  await writeFile(path.join(outside, 'secret.txt'), 'TOP-SECRET');
  const { port, asked } = await startFakeGemini(t, plan(cwd, outside));
  const sandbox = localLock({ doorPort: port, homeDir: outside, privateDirs: [] });
  const agent = antigravityAgent({ sandbox, doorPort: port, models, python, now: Date.now });
  const ask = () =>
    agent.ask({
      worker: 'gemini-pro',
      prompt: 'Say hello in a file',
      cwd,
      mode: 'edit',
      timeoutMs: 60_000,
    });
  return { ask, asked, cwd, outside };
}
