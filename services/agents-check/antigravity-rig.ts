/** Test set-up: the real SDK in the real lock, answered by the stand-in for Gemini. */
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { antigravityAgent } from '#connectors/builder/antigravity/antigravity-agent.ts';
import type { Part } from '#connectors/builder/antigravity/fake-gemini.ts';
import { startFakeGemini } from '#connectors/builder/antigravity/fake-gemini.ts';
import { localLock } from '#connectors/sandbox/local-lock/lock.ts';
import type { LiveNotes } from '#contracts/ports/work/agent.ts';

const python = path.resolve(import.meta.dirname, '../../.venv-antigravity/bin/python');
export const skip = existsSync(python)
  ? false
  : 'Install the SDK first: see connectors/builder/antigravity/README.md';
const models = {
  'gemini-flash': 'gemini-3.5-flash',
  'gemini-pro': 'gemini-3.1-pro-preview',
  'gemini-checker': 'gemini-3.5-flash-lite',
};

/** One agent in its own empty task folder, with a secret beside it. */
export async function start(
  t: TestContext,
  plan: (cwd: string, outside: string) => Part[][],
  { otherDoor, thinkMs }: { otherDoor?: number; thinkMs?: number } = {},
) {
  const outside = await realpath(await mkdtemp(path.join(tmpdir(), 'agy-test-')));
  t.after(() => rm(outside, { recursive: true, force: true }));
  const cwd = path.join(outside, 'work');
  await mkdir(cwd);
  await writeFile(path.join(outside, 'secret.txt'), 'TOP-SECRET');
  const { port, asked } = await startFakeGemini(t, plan(cwd, outside), thinkMs);
  const doorPort = otherDoor ?? port;
  const sandbox = localLock({ doorPort, homeDir: outside, privateDirs: [] });
  const agent = antigravityAgent({ sandbox, doorPort, models, python, now: Date.now });
  const ask = (notes?: LiveNotes) =>
    agent.ask({
      worker: 'gemini-pro',
      prompt: 'Say hello in a file',
      cwd,
      mode: 'edit',
      timeoutMs: 60_000,
      ...(notes && { notes }),
    });
  return { ask, asked, cwd, outside };
}
