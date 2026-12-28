/** One request to GitHub's REST API. Every failure becomes a `GitHubFailed` without the token. */
export class GitHubFailed extends Error {
  readonly status: number;
  readonly path: string;

  /** `status` is 0 when GitHub gave no answer. */
  constructor(status: number, path: string, message: string) {
    super(`GitHub answered ${status} on ${path}: ${message}`);
    this.name = 'GitHubFailed';
    this.status = status;
    this.path = path;
  }
}

export type ApiOptions = {
  apiUrl: string;
  fetch: typeof globalThis.fetch;
  token: () => Promise<string>;
};

export function restApi({ apiUrl, fetch, token }: ApiOptions) {
  return async <T>(method: string, path: string, body?: unknown): Promise<T> => {
    const secret = await token();
    let status = 0;
    try {
      const response = await fetch(`${apiUrl}${path}`, {
        method,
        headers: {
          accept: 'application/vnd.github+json',
          authorization: `Bearer ${secret}`,
          'x-github-api-version': '2022-11-28',
        },
        body: body === undefined ? null : JSON.stringify(body),
        // A followed redirect can turn a write into a read that looks like success.
        redirect: 'manual',
      });
      status = response.status;
      const text = await response.text();
      if (!response.ok) throw new Error(text);
      return parse(text) as T;
    } catch (error) {
      // The original error is dropped, not chained: it can repeat the request's headers.
      // Cut only after hiding the token, or a cut could leave half of it.
      const message = String(error)
        .replaceAll(secret || '***', '***')
        .slice(0, 300);
      throw new GitHubFailed(status, path, message);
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
