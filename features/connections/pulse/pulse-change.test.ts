/** What happens to a Pulse choice when it is changed, dropped or tested. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ConnectionBusy } from '#contracts/api/http.ts';
import { setup } from '../test-rig/fixtures.ts';
import { TOKEN, URL_ONE } from '../test-rig/test-services.ts';

const choice = { url: URL_ONE, token: TOKEN, projectId: 'p1', personId: 'u1' };

test('another project or person clears the old assignments, a new token does not', async () => {
  const { call, calls } = setup();
  const forgets = () => calls.filter(([name]) => name === 'forget').length;
  await call('POST /pulse', { body: choice });
  const first = forgets();
  await call('POST /pulse', { body: choice });
  assert.equal(forgets(), first);
  await call('POST /pulse', { body: { ...choice, personId: 'u2' } });
  assert.equal(forgets(), first + 1);
  await call('POST /pulse/drop');
  assert.equal(forgets(), first + 2);
});

test('the cards already assigned are looked at as soon as a board is chosen', async () => {
  const { call, calls } = setup();
  const looks = () =>
    calls.filter(([name]) => name === 'forget' || name === 'firstLook').map(([name]) => name);
  await call('POST /pulse', { body: choice });
  assert.deepEqual(looks(), ['forget', 'firstLook']);
  await call('POST /pulse', { body: choice });
  assert.equal(looks().length, 2, 'a new token alone is no new board');
  await call('POST /pulse', { body: { ...choice, personId: 'u2' } });
  assert.deepEqual(looks().slice(2), ['forget', 'firstLook']);
  await call('POST /pulse/drop');
  assert.deepEqual(looks().slice(4), ['forget']);
});

test('while a run is live only the token may change', async () => {
  const { call, saved, live } = setup();
  await call('POST /pulse', { body: choice });
  live.add('ann');
  await call('POST /pulse', { body: choice });
  await assert.rejects(
    call('POST /pulse', { body: { ...choice, personId: 'u2' } }),
    ConnectionBusy,
  );
  await assert.rejects(call('POST /pulse/drop'), ConnectionBusy);
  assert.equal(saved.pulse.get('ann')?.link.personId, 'u1');
  live.clear();
  await call('POST /pulse/drop');
  assert.equal(saved.pulse.size, 0);
});

test('a run that starts while Pulse is still answering blocks the change', async () => {
  const { call, live, saved, broken } = setup();
  const runStartsDuringCall = () => {
    live.add('ann');
    return null;
  };
  Object.defineProperty(broken, 'with', { get: runStartsDuringCall });
  await assert.rejects(call('POST /pulse', { body: choice }), ConnectionBusy);
  assert.equal(saved.pulse.size, 0);
});

test('the test button says so when Pulse was never connected', async () => {
  const { call } = setup();
  assert.deepEqual(await call('POST /pulse/test'), {
    ok: false,
    note: 'Pulse is not connected. Connect it on the Connectors page',
  });
});
