import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BadRequest } from '#contracts/api/http.ts';
import { PulseRefused } from '#contracts/ports/accounts/pulse-account.ts';
import { setup } from '../test-rig/fixtures.ts';
import { TOKEN, URL_ONE } from '../test-rig/test-services.ts';

const login = { url: URL_ONE, token: TOKEN };
const choice = { ...login, projectId: 'p1', personId: 'u1' };
const savedLink = {
  url: URL_ONE,
  projectId: 'p1',
  projectName: 'Factory',
  personId: 'u1',
  personName: 'Ann',
};

test('projects and people come from Pulse with the token just typed', async () => {
  const { call, saved } = setup();
  assert.deepEqual(await call('POST /pulse/projects', { body: login }), {
    projects: [{ id: 'p1', name: 'Factory' }],
  });
  const people = await call('POST /pulse/people', { body: { ...login, projectId: 'p1' } });
  assert.deepEqual(people, {
    people: [
      { id: 'u1', name: 'Ann' },
      { id: 'u2', name: 'Bob' },
    ],
  });
  assert.equal(saved.pulse.size, 0);
});

test('an address that is not on the list is refused before any request goes out', async () => {
  const { call, calls, saved } = setup();
  for (const url of ['https://evil.test', `${URL_ONE}.evil.test`, `${URL_ONE}@evil.test`, '', 7]) {
    for (const path of ['/pulse/projects', '/pulse/people', '/pulse']) {
      await assert.rejects(call(`POST ${path}`, { body: { ...choice, url } }), BadRequest);
    }
  }
  assert.deepEqual([calls, saved.pulse.size], [[], 0]);
});

test('missing or wrong fields are refused before any request goes out', async () => {
  const { call, calls } = setup();
  const bad = [undefined, null, [], {}, { ...choice, token: '' }, { ...choice, token: 5 }];
  for (const body of [...bad, { ...choice, projectId: null }, { ...choice, personId: {} }]) {
    await assert.rejects(call('POST /pulse', { body }), BadRequest, JSON.stringify(body));
  }
  assert.deepEqual(calls, []);
});

test('saving checks the project and the person again, and keeps the names Pulse gives', async () => {
  const { call, saved } = setup();
  const save = (changes: object) => call('POST /pulse', { body: { ...choice, ...changes } });
  await assert.rejects(save({ projectId: 'p9' }), BadRequest);
  await assert.rejects(save({ personId: 'u9' }), BadRequest);
  await assert.rejects(save({ token: 'wrong' }), PulseRefused);
  assert.equal(saved.pulse.size, 0);
  await save({ projectName: 'Lie' });
  assert.deepEqual(saved.pulse.get('ann'), { link: savedLink, token: TOKEN });
});
