/** Local sign-in: the good path with subject and state check. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { SignInTry } from '#contracts/ports/accounts/login.ts';
import { localPerson } from './local-person.ts';

const people = [{ subject: 'local:asha@factory.local', email: 'Asha@Factory.local', name: 'Asha' }];
const callbackUrl = 'http://localhost:3000/auth/callback';
const login = localPerson({ people, callbackUrl });
const A: SignInTry = { state: 's1', nonce: 'n1', verifier: 'v1' };

test('a listed person signs in and gets a local subject', async () => {
  const callback = new URL(login.startUrl(A, 'asha@factory.local'));
  const person = await login.finish(callback, A);
  assert.deepEqual(person, people[0]);
});

test('a wrong state is refused', async () => {
  const callback = new URL(login.startUrl(A, 'asha@factory.local'));
  const other: SignInTry = { state: 'other', nonce: 'n1', verifier: 'v1' };
  await assert.rejects(() => login.finish(callback, other), /state/);
});

test('startUrl carries the state from the attempt', () => {
  const url = new URL(login.startUrl(A, 'asha@factory.local'));
  assert.equal(url.searchParams.get('state'), 's1');
});

test('knownPeople lists the emails', () => {
  assert.deepEqual(login.knownPeople, ['Asha@Factory.local']);
});
