/** Runs git with no hooks, no user settings and no prompts, so a repo's contents cannot run code here. */
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);

const SAFE_ENV: NodeJS.ProcessEnv = {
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
  const { clean, env } = moveLogin(args);
  const safe = ['-c', 'core.hooksPath=/dev/null', '-c', 'protocol.ext.allow=never', ...clean];
  const options = { cwd, env: { ...SAFE_ENV, ...env }, maxBuffer: 64 * 1024 * 1024 };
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

/** Takes the login out of a URL argument, where every process could read it, and into git's environment. */
function moveLogin(args: string[]): { clean: string[]; env: Record<string, string> } {
  const urls = args.filter((arg) => URL.canParse(arg)).map((arg) => new URL(arg));
  const withLogin = urls.find(({ username, password }) => username || password);
  if (!withLogin) return { clean: args, env: {} };
  const { origin, username, password } = withLogin;
  const login = `${decodeURIComponent(username)}:${decodeURIComponent(password)}`;
  return {
    clean: args.map(withoutLogin),
    env: {
      GIT_CONFIG_COUNT: '1',
      // Named for this server, so git sends the login nowhere else.
      GIT_CONFIG_KEY_0: `http.${origin}/.extraHeader`,
      GIT_CONFIG_VALUE_0: `Authorization: Basic ${Buffer.from(login).toString('base64')}`,
    },
  };
}

function withoutLogin(arg: string): string {
  if (!URL.canParse(arg)) return arg;
  const url = new URL(arg);
  if (!url.username && !url.password) return arg;
  url.username = '';
  url.password = '';
  return url.toString();
}
