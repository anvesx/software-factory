/** A local stand-in for GitHub's REST API: answers from a table and keeps what it was asked. */
import type { IncomingHttpHeaders } from 'node:http';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { TestContext } from 'node:test';
import { gitHub } from './github.ts';

type Asked = { route: string; headers: IncomingHttpHeaders; body: unknown };
/** Keyed by method and path with query, such as `GET /repos/acme/shop/pulls/7`. */
export type Answers = Record<string, [status: number, body: unknown]>;

/** The fields of a pull request that GitHub sends and the connector reads, plus a few it ignores. */
export function pull(number: number, changes: Record<string, unknown> = {}) {
  return {
    id: 1000 + number,
    number,
    html_url: `https://github.com/acme/shop/pull/${number}`,
    state: 'open',
    title: 'Add totals',
    body: 'Adds the totals row.',
    head: { ref: 'factory/totals', sha: 'aaa111' },
    base: { ref: 'main', sha: 'bbb222' },
    merged_at: null,
    merge_commit_sha: null,
    ...changes,
  };
}

export const TOKEN = 'ghs_secretToken123';
export const PULLS = '/repos/acme/shop/pulls';

/** A connector to `acme/shop` that talks to a fresh fake. */
export async function connect(t: TestContext, answers: Answers, token = TOKEN) {
  const fake = await fakeGitHub(t, answers);
  const options = {
    owner: 'acme',
    repo: 'shop',
    parentBranch: 'main',
    apiUrl: fake.apiUrl,
    token: async () => token,
  };
  return { host: await gitHub(options), asked: fake.asked };
}

async function fakeGitHub(t: TestContext, answers: Answers) {
  const asked: Asked[] = [];
  const server = createServer(async (request, response) => {
    let text = '';
    for await (const chunk of request) text += chunk;
    const route = `${request.method} ${decodeURIComponent(request.url ?? '')}`;
    asked.push({ route, headers: request.headers, body: text ? JSON.parse(text) : null });
    const [status, body] = answers[route] ?? [404, { message: 'Not Found' }];
    response.writeHead(status, { 'content-type': 'application/json' });
    response.end(typeof body === 'string' ? body : JSON.stringify(body));
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  t.after(() => new Promise((done) => server.close(done)));
  return { apiUrl: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, asked };
}
