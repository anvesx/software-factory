/** A real server on port 0 in a temp folder, and a raw HTTP client that sends paths untouched. */
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import type { ApiRoute } from '#contracts/api/http.ts';
import type { SignInTry } from '#contracts/ports/accounts/login.ts';
import { apiServer } from '../server.ts';
import type { Reply } from './test-client.ts';
import { testClient } from './test-client.ts';
import { testLogin, testPeople, testSessions } from './test-ports.ts';

export const ORIGIN = 'http://console.test';
export type { Reply };

export async function start(t: TestContext, routes: ApiRoute[] = [], origin = ORIGIN) {
  const { root, consoleDir } = await makeConsole();
  const clock = { now: new Date('2026-01-01T00:00:00Z') };
  const now = () => clock.now;
  const { people, rows } = testPeople(now);
  const finished: SignInTry[] = [];
  const newAttempt = signInAttempts();
  const server = apiServer({
    routes,
    login: testLogin(finished),
    people,
    sessions: testSessions(rows, now),
    consoleDir,
    origin,
    newAttempt,
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  t.after(async () => closeServer(server, root));
  const { port } = server.address() as AddressInfo;
  const { send, post, signIn } = testClient(port, origin);
  return { send, post, signIn, clock, rows, finished };
}

async function makeConsole(): Promise<{ root: string; consoleDir: string }> {
  const root = await mkdtemp(path.join(tmpdir(), 'api-'));
  const consoleDir = path.join(root, 'console');
  await mkdir(consoleDir);
  await writeFile(path.join(root, 'package.json'), '{"secret":true}');
  await writeFile(path.join(consoleDir, 'index.html'), '<h1>console</h1>');
  await writeFile(path.join(consoleDir, 'view.ts'), 'export const n: number = 1;\n');
  await writeFile(path.join(consoleDir, 'view.test.ts'), 'export {};\n');
  await symlink(path.join(root, 'package.json'), path.join(consoleDir, 'link.json'));
  return { root, consoleDir };
}

function signInAttempts(): () => SignInTry {
  let tries = 0;
  return function newAttempt() {
    const n = ++tries;
    return { state: `state${n}`, nonce: `nonce${n}`, verifier: `verifier${n}` };
  };
}

async function closeServer(server: ReturnType<typeof apiServer>, root: string): Promise<void> {
  server.close();
  await rm(root, { recursive: true, force: true });
}
