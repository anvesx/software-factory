/** Asks an agent about a ticket in an empty folder, so it has no code to read or change. */
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import path from 'node:path';
import type { Agent, AgentTask, Worker } from '#contracts/ports/work/agent.ts';
import type { Check } from '#packages/agent-kit/ask-json.ts';
import { askJson } from '#packages/agent-kit/ask-json.ts';

export type Reader = { agent: Agent; workDir: string; worker: Worker };

const TIMEOUT_MS = 5 * 60_000;

export async function askReader<T>(reader: Reader, prompt: string, check: Check<T>): Promise<T> {
  await mkdir(reader.workDir, { recursive: true });
  const cwd = await mkdtemp(path.join(reader.workDir, 'check-'));
  try {
    const task = {
      worker: reader.worker,
      prompt,
      cwd,
      mode: 'read' as const,
      timeoutMs: TIMEOUT_MS,
    } satisfies AgentTask;
    return await askJson(reader.agent, task, check);
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
}
