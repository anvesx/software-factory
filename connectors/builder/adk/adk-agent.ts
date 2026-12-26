/** ADK agent: spawns a worker per task, each with its own temp folder. */
import { mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { type Agent, AgentFailed, type AgentTask } from '#contracts/ports/agent.ts';
import type { Sandbox } from '#contracts/ports/sandbox.ts';
import { readAnswer } from './read-answer.ts';

const WORKER_FILE = path.join(import.meta.dirname, 'worker.ts');

function isGemini(worker: string): worker is 'gemini-flash' | 'gemini-pro' {
  return worker === 'gemini-flash' || worker === 'gemini-pro';
}

export function adkAgent(options: {
  sandbox: Sandbox;
  doorPort: number;
  models: Record<string, string>;
  now: () => number;
}): Agent {
  const { sandbox, doorPort, models, now } = options;
  return {
    async ask(task: AgentTask) {
      if (task.mode !== 'read') throw new AgentFailed(task.worker, 'only read mode is supported');
      if (!isGemini(task.worker)) throw new AgentFailed(task.worker, 'not a Gemini model');
      const model = models[task.worker];
      if (!model) throw new AgentFailed(task.worker, 'model not configured');
      const started = now();
      const temp = await realpath(await mkdtemp(path.join(tmpdir(), 'adk-run-')));
      try {
        const job = { prompt: task.prompt, model, folder: task.cwd, doorPort };
        const jobFile = path.join(temp, 'job.json');
        await writeFile(jobFile, JSON.stringify(job));
        const result = await sandbox.run({
          command: '/usr/bin/env',
          args: [`HOME=${temp}`, 'node', WORKER_FILE, jobFile],
          cwd: task.cwd,
          writable: [temp],
          network: 'model-door',
          timeoutMs: task.timeoutMs,
        });
        const text = readAnswer(result, task.worker);
        return { text, worker: task.worker, tookMs: now() - started };
      } finally {
        await rm(temp, { recursive: true, force: true });
      }
    },
  };
}
