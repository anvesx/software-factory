/** The console's calls to the server, and what a refusal looks like. */
import type { ApiError } from '#contracts/api/console.ts';

export type Fetch = (url: string, init?: RequestInit) => Promise<Response>;
export type Body = Readonly<Record<string, string | number | boolean>>;
export type Api = {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body?: Body): Promise<T>;
};

/** The server said no, or could not be reached (status 0). The message is meant for the person. */
export class Refusal extends Error {
  override name = 'Refusal';
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const LIMIT_MS = 10_000;
/** The console's only way to the server. A server that goes quiet counts as one that is not there. */
export function makeApi(fetch: Fetch, limitMs = LIMIT_MS): Api {
  const ask = async <T>(path: string, init?: RequestInit): Promise<T> => {
    const signal = AbortSignal.timeout(limitMs);
    const lost = () => {
      const quiet = 'The server did not answer in time. Look at the run before you try again.';
      throw new Refusal(0, signal.aborted ? quiet : 'The console cannot reach the server.');
    };
    const answer = await fetch(path, { ...init, signal }).catch(lost);
    const body = jsonOf(await answer.text().catch(lost)) as T | ApiError | null;
    if (answer.ok && body !== null) return body as T;
    const said = (body as ApiError | null)?.error;
    throw new Refusal(answer.status, said ?? `The server answered ${answer.status}.`);
  };
  const headers = { 'content-type': 'application/json' };
  return {
    get: (path) => ask(path),
    post: (path, body = {}) => ask(path, { method: 'POST', headers, body: JSON.stringify(body) }),
  };
}

function jsonOf(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    // An answer that is not JSON has no sentence of its own, so the status speaks for it.
    return null;
  }
}
