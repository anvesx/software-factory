/** Signs a person in through the stand-in Google, the way a browser would. */
import assert from 'node:assert/strict';
import { continueAs } from '../stand-ins/google.ts';
import type { Person } from '../test-rig/test-person.ts';
import { personWith } from '../test-rig/test-person.ts';

export async function signInWithGoogle(origin: string, email: string): Promise<Person> {
  const start = await fetch(`${origin}/auth/start`, { redirect: 'manual' });
  const googlePage = new URL(String(start.headers.get('location')));
  assert.equal(googlePage.host, 'accounts.google.com');
  const cookie = start.headers.getSetCookie()[0]?.split(';')[0] ?? '';
  const back = continueAs(email, googlePage);
  const reply = await fetch(back, { redirect: 'manual', headers: { cookie } });
  const session = reply.headers.getSetCookie().find((one) => one.startsWith('factory_session='));
  assert.ok(session, `no session: ${reply.status} ${await reply.text()}`);
  return personWith(origin, session.split(';')[0] ?? '');
}
