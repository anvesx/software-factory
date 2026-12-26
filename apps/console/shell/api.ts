// The two ways the console asks the server for things, and the one way a refusal comes back.
import type { ApiError } from '#contracts/api/console.ts';

export type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

/** The server said no, or could not be reached (status 0). The message is for the person. */
export class Refusal extends Error {
  override name = 'Refusal';
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export type Api = {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body?: { value?: string; text?: string }): Promise<T>;
};

export function makeApi(fetch: Fetch): Api {
  async function call<T>(path: string, init?: RequestInit): Promise<T> {
    let response: Response;
    try {
      response = await fetch(path, init);
    } catch {
      throw new Refusal(0, 'The console cannot reach the server.');
    }
    // A proxy or a crash can answer with no JSON at all; the status still has to be told.
    const body: unknown = await response.json().catch(() => null);
    if (response.ok && body !== null) return body as T;
    const said = (body as Partial<ApiError> | null)?.error;
    throw new Refusal(response.status, said ?? `The server answered ${response.status}.`);
  }

  return {
    get: (path) => call(path),
    post: (path, body = {}) =>
      call(path, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
  };
}
