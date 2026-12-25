/** Runs git with no hooks, no user settings and no prompts, so a repo's contents cannot run code here. */
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);

const SAFE_ENV = {
  PATH: process.env.PATH,
  HOME: '/nonexistent',
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_TERMINAL_PROMPT: '0',
  GIT_AUTHOR_NAME: 'factory',
  GIT_AUTHOR_EMAIL: 'factory@localhost',
  GIT_COMMITTER_NAME: 'factory',
  GIT_COMMITTER_EMAIL: 'factory@localhost',
};

export async function git(args: string[], cwd?: string): Promise<string> {
  const safe = ['-c', 'core.hooksPath=/dev/null', '-c', 'protocol.ext.allow=never', ...args];
  const options = { cwd, env: SAFE_ENV, maxBuffer: 64 * 1024 * 1024 };
  const { stdout } = await run('git', safe, options).catch(hideLogin);
  return stdout;
}

/** A remote address can hold a token, and git's errors repeat the address. */
function hideLogin(error: Error & { stderr?: string }): never {
  const clean = (text = '') => text.replace(/\/\/[^/\s@]+@/g, '//');
  throw Object.assign(new Error(clean(error.message)), {
    code: (error as { code?: unknown }).code,
    stderr: clean(error.stderr),
  });
}
