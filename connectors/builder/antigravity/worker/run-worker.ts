/** Builds the sandbox command for running the Antigravity worker. */
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { GeminiWorker } from '#contracts/ports/work/agent.ts';
import type { Sandbox, SandboxCommand } from '#contracts/ports/work/sandbox.ts';

export type ModelMap = Record<GeminiWorker, string>;

export async function runWorkerInSandbox(parts: {
  sandbox: Sandbox;
  doorPort: number;
  models: ModelMap;
  python: string;
  cwd: string;
  state: string;
  port: number;
  worker: GeminiWorker;
  prompt: string;
  timeoutMs: number;
  callId?: string;
}) {
  const { sandbox, doorPort, models, python, cwd, state, port, worker, prompt, timeoutMs, callId } =
    parts;
  const call = callId ? `/calls/${callId}` : '';
  const job = {
    prompt,
    model: models[worker],
    folder: cwd,
    baseUrl: `http://127.0.0.1:${doorPort}/gemini${call}`,
    port,
    state,
  };
  const jobFile = path.join(state, 'job.json');
  await writeFile(jobFile, JSON.stringify(job));
  const workerPath = path.resolve(import.meta.dirname, './worker.py');
  const command: SandboxCommand = {
    command: '/usr/bin/env',
    args: [
      `HOME=${state}`,
      'NO_PROXY=localhost,127.0.0.1',
      'no_proxy=localhost,127.0.0.1',
      python,
      workerPath,
      jobFile,
    ],
    cwd,
    writable: [cwd, state],
    network: 'model-door',
    listenPort: port,
    timeoutMs,
  };
  return sandbox.run(command);
}
