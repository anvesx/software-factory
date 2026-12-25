/** How the door behaves when a tunnel or its upstream breaks. */
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { connect } from 'node:net';
import { test } from 'node:test';
import { openDoor } from './door-rig.ts';

test('a client that hangs up midway leaves the door serving the next one', async (t) => {
  const { door, tunnel, upstreams } = await openDoor(t, ['api.model.test']);
  const early = connect(door.port, '127.0.0.1');
  early.write('CONNECT api.model.test:443 HTTP/1.1\r\n\r\n', () => early.resetAndDestroy());
  await once(early, 'close');
  const open = await tunnel('api.model.test:443');
  const upstream = upstreams.at(-1);
  assert.ok(upstream);
  const upstreamClosed = once(upstream, 'close');
  open.socket.resetAndDestroy();
  await upstreamClosed;
  assert.equal((await tunnel('api.model.test:443')).status, 200);
});

test('an upstream that cannot be reached gives 502', async (t) => {
  const { tunnel } = await openDoor(t, ['api.model.test'], 1);
  assert.equal((await tunnel('api.model.test:443')).status, 502);
});

test('close ends open tunnels and then resolves', async (t) => {
  const { door, tunnel } = await openDoor(t, ['api.model.test']);
  const { socket, status } = await tunnel('api.model.test:443');
  assert.equal(status, 200);
  const ended = once(socket, 'close');
  socket.resume();
  await door.close();
  await ended;
});
