import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import path from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { tempDir } from '#packages/test-kit/repo.ts';
import { dial, listen, run, sh } from './probe.ts';

test('with no network a command cannot reach a server that the door setting reaches', async () => {
  const cwd = await tempDir();
  const server = await listen({ host: '127.0.0.1', port: 0 });
  const attempt = { cwd, ...dial(server.port), doorPort: server.port };
  assert.equal((await run(attempt)).output, 'EPERM\n');
  assert.equal((await run({ ...attempt, network: 'model-door' })).output, 'connected\n');
});

test('with model-door a command reaches the door port and no other local port', async () => {
  const cwd = await tempDir();
  const door = await listen({ host: '127.0.0.1', port: 0 });
  const other = await listen({ host: '127.0.0.1', port: 0 });
  const locked = { cwd, doorPort: door.port, network: 'model-door' as const };
  assert.equal((await run({ ...locked, ...dial(door.port) })).output, 'connected\n');
  assert.equal((await run({ ...locked, ...dial(other.port) })).output, 'EPERM\n');
  assert.equal(
    (await run({ ...locked, doorPort: other.port, ...dial(other.port) })).output,
    'connected\n',
  );
});

test('a command cannot connect to a unix socket the test opened', async () => {
  const cwd = await tempDir();
  const socket = path.join(cwd, 's');
  await listen({ path: socket });
  const attempt = dial(socket);
  for (const network of ['none', 'model-door'] as const) {
    const locked = await run({ cwd, writable: [cwd], network, ...attempt });
    assert.equal(locked.output, 'EPERM\n', network);
  }
  // Without the lock the same program connects, so the refusal above is the lock's.
  const { stdout: open } = await promisify(execFile)(attempt.command, attempt.args);
  assert.equal(open, 'connected\n');
});

test('only the open door reaches the name lookup socket', async () => {
  const locked = { cwd: await tempDir(), ...dial('/private/var/run/mDNSResponder') };
  assert.equal((await run(locked)).output, 'EPERM\n');
  assert.equal((await run({ ...locked, network: 'model-door' })).output, 'connected\n');
});

test('the proxy names point at the door only when the door is open', async () => {
  const cwd = await tempDir();
  const env = { cwd, command: '/usr/bin/env', doorPort: 4100 };
  const open = (await run({ ...env, network: 'model-door' })).output;
  for (const name of ['HTTPS_PROXY', 'HTTP_PROXY', 'ALL_PROXY']) {
    assert.match(open, new RegExp(`^${name}=http://localhost:4100$`, 'm'));
  }
  assert.doesNotMatch((await run(env)).output, /PROXY/);
});

test('a command is told where the certificates are only when the door is open', async () => {
  const cwd = await tempDir();
  const script = 'echo "$SSL_CERT_FILE"; grep -c "BEGIN CERTIFICATE" "$SSL_CERT_FILE"';
  const open = await run({ cwd, network: 'model-door', ...sh(script) });
  assert.match(open.output, /^\/etc\/ssl\/cert\.pem\n[1-9]\d*\n$/);
  assert.equal((await run({ cwd, ...sh('echo "$SSL_CERT_FILE"') })).output, '\n');
});
