/** What the local sign-in lets through, and what it refuses. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LoginRefused } from '#contracts/ports/login.ts';
import { localPerson } from './local-person.ts';

const people = [{ email: 'Asha@Factory.local', name: 'Asha' }];
const callbackUrl = 'http://localhost:3000/auth/callback';
const login = localPerson({ people, callbackUrl });
const answer = (email: string) => new URL(`${callbackUrl}?email=${encodeURIComponent(email)}`);

test('a listed person signs in and comes back with their name', async () => {
  assert.deepEqual(login.knownPeople, ['Asha@Factory.local']);
  const callback = new URL(login.startUrl('s1', 'asha@factory.local'));
  assert.deepEqual(await login.finish(callback), people[0]);
});

test('an unlisted email is refused at the start and at the finish', async () => {
  assert.throws(() => login.startUrl('s1', 'eve@factory.local'), LoginRefused);
  assert.throws(() => login.startUrl('s1'), LoginRefused);
  await assert.rejects(login.finish(answer('eve@factory.local')), LoginRefused);
  await assert.rejects(login.finish(new URL(callbackUrl)), LoginRefused);
});

test('only this machine may use the local sign-in', () => {
  for (const url of ['https://factory.example.com/auth/callback', 'http://localhost.evil.com/']) {
    assert.throws(() => localPerson({ people, callbackUrl: url }), LoginRefused);
  }
  localPerson({ people, callbackUrl: 'http://127.0.0.1:3000/auth/callback' });
});

test('a state with & and spaces survives the trip', () => {
  const url = new URL(login.startUrl('a b&email=eve', 'asha@factory.local'));
  assert.equal(url.searchParams.get('state'), 'a b&email=eve');
  assert.deepEqual(url.searchParams.getAll('email'), ['asha@factory.local']);
});
