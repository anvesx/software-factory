/** What the door lets through and what it refuses. */
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { openDoor } from './door-rig.ts';

test('a listed host gets a tunnel and bytes pass both ways', async (t) => {
  const { tunnel, lines, dialled } = await openDoor(t, ['API.model.test', '*.example.com']);
  for (const target of ['api.MODEL.test:443', 'eu.api.example.com:443']) {
    const { socket, status } = await tunnel(target);
    assert.equal(status, 200);
    socket.write('ping');
    assert.equal(String((await once(socket, 'data'))[0]), 'ping');
  }
  assert.deepEqual(dialled, ['api.model.test:443', 'eu.api.example.com:443']);
  assert.deepEqual(lines[0], { host: 'api.model.test', port: 443, allowed: true });
  assert.equal(lines.length, 2);
});

test('an unlisted host gets 403 and is never dialled', async (t) => {
  const { tunnel, lines, dialled } = await openDoor(t, ['api.model.test']);
  assert.equal((await tunnel('other.test:443')).status, 403);
  assert.deepEqual(dialled, []);
  assert.deepEqual(lines, [{ host: 'other.test', port: 443, allowed: false }]);
});

test('a wildcard matches only hosts under its domain', async (t) => {
  const { tunnel, dialled } = await openDoor(t, ['*.example.com']);
  const hosts = ['evil-example.com', 'example.com.evil.net', 'example.com', '.example.com'];
  for (const host of [...hosts, 'evil.net/.example.com']) {
    assert.equal((await tunnel(`${host}:443`)).status, 403, host);
  }
  assert.deepEqual(dialled, []);
});

test('another port or an IP address gets 403, listed or not', async (t) => {
  const { tunnel, dialled } = await openDoor(t, ['api.model.test', '10.0.0.1', '::1']);
  for (const target of ['api.model.test:22', 'api.model.test', '10.0.0.1:443', '[::1]:443']) {
    assert.equal((await tunnel(target)).status, 403, target);
  }
  assert.deepEqual(dialled, []);
});

test('a plain GET through the proxy gets 403', async (t) => {
  const { send, lines, dialled } = await openDoor(t, ['api.model.test']);
  assert.equal((await send('GET http://api.model.test/v1')).status, 403);
  assert.deepEqual(dialled, []);
  assert.deepEqual(lines, [{ host: 'api.model.test', port: 80, allowed: false }]);
});
