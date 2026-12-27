/** One request to Pulse's REST API. Every failure becomes a `PulseFailed` without the token. */
const WAIT_MS = 15_000;

export class PulseFailed extends Error {
  readonly status: number;

  /** `status` is 0 when Pulse gave no answer. */
  constructor(status: number, path: string, message: string) {
    super(`Pulse failed on ${path}: ${status || 'no answer'}: ${message}`);
    this.name = 'PulseFailed';
    this.status = status;
  }
}

export type Api = (method: string, path: string, body?: unknown) => Promise<unknown>;

export function pulseApi({
  url,
  token,
  fetch = globalThis.fetch,
}: {
  url: string;
  token: string;
  fetch?: typeof globalThis.fetch;
}): Api {
  return async (method, path, body) => {
    let status = 0;
    try {
      const response = await fetch(`${url}${path}`, {
        method,
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: body === undefined ? null : JSON.stringify(body),
        // A followed redirect can turn a write into a read that looks like success.
        redirect: 'manual',
        signal: AbortSignal.timeout(WAIT_MS),
      });
      status = response.status;
      const text = await response.text();
      if (!response.ok) throw new Error(text);
      return parse(text);
    } catch (error) {
      // The original error is dropped, not chained: it can repeat the request's headers.
      // Cut only after hiding the token, or a cut could leave half of it.
      const message = String(error).replaceAll(token, '***').slice(0, 300);
      throw new PulseFailed(status, path, message);
    }
  };
}

/** The parser's own error quotes the text, cut where it likes, so it is replaced. */
function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('the answer was not JSON');
  }
}
