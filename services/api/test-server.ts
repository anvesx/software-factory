/** A real server on port 0 in a temp folder, and a raw HTTP client that sends paths untouched. */
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { type IncomingHttpHeaders, request } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import type { ApiRoute } from '#contracts/api/http.ts';
import { LoginRefused } from '#contracts/ports/login.ts';
import { apiServer } from './server.ts';

export const ORIGIN = 'http://console.test';
export type Reply = { status: number; headers: IncomingHttpHeaders; text: string };

export async function start(t: TestContext, routes: ApiRoute[] = []) {
  const root = await mkdtemp(path.join(tmpdir(), 'api-'));
  const consoleDir = path.join(root, 'console');
  await mkdir(consoleDir);
  await writeFile(path.join(root, 'package.json'), '{"secret":true}');
  await writeFile(path.join(consoleDir, 'index.html'), '<h1>console</h1>');
  await writeFile(path.join(consoleDir, 'view.ts'), 'export const n: number = 1;\n');
  await writeFile(path.join(consoleDir, 'view.test.ts'), 'export {};\n');
  await symlink(path.join(root, 'package.json'), path.join(consoleDir, 'link.json'));
  const clock = { now: new Date('2026-01-01T00:00:00Z') };
  let secrets = 0;
  const server = apiServer({
    routes,
    login: {
      knownPeople: ['ann@x.test'],
      startUrl: (state, hint) => `/auth/callback?state=${state}&who=${hint}`,
      finish: async (url) => {
        const email = url.searchParams.get('who') ?? '';
        if (email === 'bad@x.test') throw new LoginRefused('unknown person');
        return { email, name: 'Ann' };
      },
    },
    people: { 'ann@x.test': 'requester', 'vic@x.test': 'viewer' },
    roleOf: (people, email) => people[email] ?? null,
    allowedActions: (role) => (role === 'viewer' ? ['view'] : ['view', 'start']),
    consoleDir,
    origin: ORIGIN,
    newSecret: () => `secret${++secrets}`,
    now: () => clock.now,
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  t.after(async () => {
    server.close();
    await rm(root, { recursive: true, force: true });
  });
  const { port } = server.address() as AddressInfo;

  function send(method: string, url: string, headers: Record<string, string> = {}, body = '') {
    return new Promise<Reply>((resolve, reject) => {
      const options = { host: '127.0.0.1', port, method, path: url, headers };
      const req = request(options, (res) => {
        let text = '';
        res.setEncoding('utf8').on('data', (chunk) => (text += chunk));
        res.on('end', () => resolve({ status: res.statusCode ?? 0, headers: res.headers, text }));
      });
      req.on('error', reject).end(body);
    });
  }
  const post = (url: string, cookie = '', body = '{}', headers: Record<string, string> = {}) =>
    send(
      'POST',
      url,
      { cookie, origin: ORIGIN, 'content-type': 'application/json', ...headers },
      body,
    );
  async function signIn(email = 'ann@x.test') {
    const first = await send('GET', `/auth/start?as=${email}`);
    const cookie = first.headers['set-cookie']?.[0]?.split(';')[0] ?? '';
    const back = await send('GET', String(first.headers.location), { cookie });
    const session = back.headers['set-cookie']?.find((c) => c.startsWith('factory_session='));
    return { back, cookie: session?.split(';')[0] ?? '' };
  }
  return { send, post, signIn, clock };
}
