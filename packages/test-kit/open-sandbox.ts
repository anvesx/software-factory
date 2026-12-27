/** Runs real commands with no lock, so step tests see real test runners. Never used outside tests. */
import { execFile } from 'node:child_process';
import type { SandboxResult } from '#contracts/ports/work/sandbox.ts';
import { FakeSandbox } from './fakes.ts';

/** A test runner started inside another one stays silent unless this variable is gone. */
const { NODE_TEST_CONTEXT: _outer, ...env } = process.env;

export const openSandbox = () =>
  new FakeSandbox(
    ({ command, args, cwd, timeoutMs }) =>
      new Promise<SandboxResult>((resolve) => {
        const options = { cwd, env, timeout: timeoutMs };
        execFile(command, args, options, (error, stdout, stderr) => {
          const exitCode = error ? Number(error.code) || 1 : 0;
          resolve({ exitCode, output: `${stdout}${stderr}`, timedOut: error?.killed === true });
        });
      }),
  );
