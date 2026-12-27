/** A small GitHub on this machine: pages, answers and failures shaped like the real ones. */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { TestContext } from 'node:test';

export type Asked = {
  method: string;
  path: string;
  query: URLSearchParams;
  login: string;
  body: Record<string, unknown>;
};
type Answer = { status?: number; json?: unknown; link?: string | undefined };
export type Handler = (asked: Asked) => Answer | undefined;

async function read(req: IncomingMessage, base: string): Promise<Asked> {
  let text = '';
  for await (const part of req) text += part;
  const url = new URL(req.url ?? '/', base);
  const type = req.headers['content-type'] ?? '';
  let body: Record<string, unknown> = {};
  if (text && type.includes('json')) body = JSON.parse(text);
  else if (text && type.includes('x-www-form-urlencoded'))
    body = Object.fromEntries(new URLSearchParams(text));
  else if (text) throw new Error(`GitHub cannot read a ${type || 'nameless'} body`);
  return {
    method: req.method ?? '',
    path: url.pathname,
    query: url.searchParams,
    login: req.headers.authorization ?? '',
    body,
  };
}

/** `Link` works as at GitHub: an absolute address, and none on the last page. */
export function page(all: unknown[], key: string, { query, path }: Asked, base: string) {
  const size = Math.min(Number(query.get('per_page') ?? 30), 100);
  const at = Number(query.get('page') ?? 1);
  const next = new URL(`${path}?per_page=${size}&page=${at + 1}`, base);
  return {
    json: { total_count: all.length, [key]: all.slice((at - 1) * size, at * size) },
    link: at * size < all.length ? `<${next}>; rel="next"` : undefined,
  };
}

/** `handler` answers each request; `undefined` is a 404. GitHub sends forms unless JSON is asked for. */
export async function fakeGitHub(t: TestContext, handler: (base: string) => Handler) {
  const asked: Asked[] = [];
  const base = () => `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const reply = (req: IncomingMessage, res: ServerResponse, answer: Answer | undefined) => {
    const { status = 200, json, link } = answer ?? {};
    if (link) res.setHeader('link', link);
    const wantsJson = /json/.test(req.headers.accept ?? '');
    if (req.url?.startsWith('/login/') && !wantsJson)
      res.end(new URLSearchParams(json as Record<string, string>).toString());
    else {
      res.writeHead(answer ? status : 404, { 'content-type': 'application/json' });
      res.end(typeof json === 'string' ? json : JSON.stringify(json ?? { message: 'Not Found' }));
    }
  };
  const server = createServer(async (req, res) => {
    try {
      const request = await read(req, base());
      asked.push(request);
      reply(req, res, handler(base())(request));
    } catch (error) {
      reply(req, res, { status: 400, json: { message: String(error) } });
    }
  });
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready));
  t.after(() => server.close());
  return { asked, url: base() };
}
