/** An editing agent that runs Google's Antigravity SDK in a locked sandbox. */
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { type Agent, AgentFailed, isGemini } from '#contracts/ports/agent.ts';
import type { Sandbox } from '#contracts/ports/sandbox.ts';
import { checked } from './answer.ts';
import { startMail } from './note-mail.ts';
import { Ports } from './ports.ts';
import { type ModelMap, runWorkerInSandbox } from './run-worker.ts';

type Options = {
  sandbox: Sandbox;
  doorPort: number;
  models: ModelMap;
  python: string;
  freePort?: () => Promise<number>;
  now: () => number;
  notesEveryMs?: number;
};

export function antigravityAgent(options: Options): Agent {
  const { sandbox, doorPort, models, python, now, notesEveryMs = 500 } = options;
  const ports = new Ports(options.freePort ?? systemPort);
  return {
    async ask({ worker, prompt, cwd, mode, timeoutMs, notes }) {
      if (!isGemini(worker)) throw new AgentFailed(worker, 'not a Gemini model');
      if (mode === 'read') throw new AgentFailed(worker, 'this agent only edits');
      const started = now();
      const state = await mkdtemp(path.join(tmpdir(), 'antigravity-'));
      const stopMail = notes && startMail({ notes, state, everyMs: notesEveryMs });
      try {
        const task = { sandbox, doorPort, models, python, cwd, state, worker, prompt, timeoutMs };
        const result = await ports.hold((port) => runWorkerInSandbox({ ...task, port }));
        return { text: checked(result, worker), worker, tookMs: now() - started };
      } finally {
        await stopMail?.();
        await rm(state, { recursive: true, force: true });
      }
    },
  };
}

/** Asks the system for a port nobody is using now. */
async function systemPort(): Promise<number> {
  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  server.close();
  if (!address || typeof address === 'string') throw new Error('Could not get a free port');
  return address.port;
}
