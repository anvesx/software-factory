/** Shared by the machine tests: one lock, one run, and small programs that try to get out. */
import { once } from 'node:events';
import type { ListenOptions } from 'node:net';
import { createServer } from 'node:net';
import type { SandboxCommand } from '#contracts/ports/work/sandbox.ts';
import { localLock } from './lock.ts';

type Run = Partial<SandboxCommand & { doorPort: number; privateDirs: string[] }> & { cwd: string };

export function run({ doorPort = 1024, privateDirs = [], ...command }: Run) {
  const lock = localLock({ doorPort, privateDirs, homeDir: command.cwd });
  const defaults = { command: '/bin/sh', args: [], writable: [], network: 'none' as const };
  return lock.run({ ...defaults, timeoutMs: 20_000, ...command });
}

export const sh = (script: string) => ({ args: ['-c', script] });

/** Prints `connected`, or the error code. `target` is a port or a unix socket path. */
export const dial = (target: number | string) => ({
  command: process.execPath,
  args: [
    '-e',
    `const s = require('node:net').connect(${JSON.stringify(target)});
     s.on('connect', () => { console.log('connected'); s.destroy(); });
     s.on('error', (e) => console.log(e.code));`,
  ],
});

export async function listen(options: ListenOptions) {
  const server = createServer((socket) => socket.destroy());
  // A failed test must not leave the run waiting on an open server.
  server.listen(options).unref();
  await once(server, 'listening');
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  return { port };
}
