/** Runs one program as its own process group, so the program and its children stop together. */
import { spawn } from 'node:child_process';
import type { SandboxResult } from '#contracts/ports/work/sandbox.ts';

const KEPT_CHARACTERS = 200_000;

type Options = { cwd: string; env: Record<string, string>; timeoutMs: number };

export function runGroup(program: string, args: string[], options: Options) {
  const { cwd, env, timeoutMs } = options;
  return new Promise<SandboxResult>((resolve, reject) => {
    const child = spawn(program, args, {
      cwd,
      env,
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    let timedOut = false;
    for (const stream of [child.stdout, child.stderr]) {
      stream.setEncoding('utf8').on('data', (text: string) => {
        output = (output + text).slice(-KEPT_CHARACTERS);
      });
    }
    const timer = setTimeout(() => {
      timedOut = true;
      killGroup(child.pid);
      // A child that left the group may still hold the pipes. Do not wait for it.
      child.stdout.destroy();
      child.stderr.destroy();
    }, timeoutMs);
    child.on('exit', () => killGroup(child.pid));
    child.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ exitCode: timedOut ? null : code, output, timedOut });
    });
  });
}

function killGroup(pid: number | undefined): void {
  if (pid === undefined) return;
  try {
    process.kill(-pid, 'SIGKILL');
  } catch (error) {
    // ESRCH: nothing is left in the group. macOS says EPERM when only the dead are left.
    const { code } = error as NodeJS.ErrnoException;
    if (code !== 'ESRCH' && code !== 'EPERM') throw error;
  }
}
