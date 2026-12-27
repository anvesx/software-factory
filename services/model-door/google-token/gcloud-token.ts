/** Google token: runs gcloud, keeps the token 45 minutes, never shows it in an error. */
import { spawn } from 'node:child_process';

const MINUTE = 60_000;
const LIFETIME = 45 * MINUTE;
const TIMEOUT = 20_000;

export class GoogleSignInNeeded extends Error {
  name = 'GoogleSignInNeeded';
  constructor() {
    super('Run gcloud auth login, then try again.');
  }
}

export function gcloudToken(options: {
  run?: (command: string, args: string[]) => Promise<{ exitCode: number; output: string }>;
  now?: () => number;
}): (fresh?: boolean) => Promise<string> {
  const run = options.run ?? defaultRun;
  const now = options.now ?? Date.now;
  let current: { token: string; at: number } | null = null;
  let pending: Promise<string> | null = null;

  return async (fresh = false) => {
    if (current && !fresh && now() < current.at + LIFETIME) return current.token;
    if (pending) return pending;
    pending = loadToken(run, now)
      .then((loaded) => {
        current = loaded;
        return loaded.token;
      })
      .finally(() => {
        pending = null;
      });
    return pending;
  };
}

async function loadToken(
  run: (command: string, args: string[]) => Promise<{ exitCode: number; output: string }>,
  now: () => number,
): Promise<{ token: string; at: number }> {
  try {
    const result = await run('gcloud', ['auth', 'print-access-token']);
    if (result.exitCode !== 0 || !result.output.trim()) throw new GoogleSignInNeeded();
    return { token: result.output.trim(), at: now() };
  } catch (error) {
    if (error instanceof GoogleSignInNeeded) throw error;
    throw new GoogleSignInNeeded();
  }
}

async function defaultRun(command: string, args: string[]) {
  return new Promise<{ exitCode: number; output: string }>((resolve) => {
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'ignore'] });
    let output = '';
    const timer = setTimeout(() => child.kill(), TIMEOUT);
    child.on('error', () => {
      clearTimeout(timer);
      resolve({ exitCode: 1, output: '' });
    });
    child.stdout.on('data', (d) => (output += d));
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ exitCode: code ?? 1, output });
    });
  });
}
