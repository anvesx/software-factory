import type { ApiError } from '#contracts/api/console.ts';

export type Fetch = (url: string, init?: RequestInit) => Promise<Response>;
export type Body = { value?: string; text?: string };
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

/** The console's only way to the server. */
export function makeApi(fetch: Fetch): Api {
  const ask = async <T>(path: string, init?: RequestInit): Promise<T> => {
    const answer = await fetch(path, init).catch(() => {
      throw new Refusal(0, 'The console cannot reach the server.');
    });
    const body = (await answer.json().catch(() => null)) as T | ApiError | null;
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
