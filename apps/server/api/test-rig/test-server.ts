/** A real server on port 0, and a raw HTTP client that sends paths untouched. */
import type { AddressInfo } from 'node:net';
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
    origin,
    newAttempt,
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  t.after(async () => closeServer(server));
  const { port } = server.address() as AddressInfo;
  const { send, post, signIn } = testClient(port, origin);
  return { send, post, signIn, clock, rows, finished };
}

function signInAttempts(): () => SignInTry {
  let tries = 0;
  return function newAttempt() {
    const n = ++tries;
    return { state: `state${n}`, nonce: `nonce${n}`, verifier: `verifier${n}` };
  };
}

async function closeServer(server: ReturnType<typeof apiServer>): Promise<void> {
  server.close();
}
