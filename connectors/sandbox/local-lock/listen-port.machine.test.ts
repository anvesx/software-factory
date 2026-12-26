/** In the real lock: a command may take calls on its own port and reach no other port. */
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { test } from 'node:test';
import { tempDir } from '#packages/test-kit/repo.ts';
import { dial, listen, run } from './probe.ts';

async function freePort(): Promise<number> {
  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  server.close();
  await once(server, 'close');
  assert.ok(address && typeof address === 'object');
  return address.port;
}

/** Listens on `port`, calls itself, and prints `connected` or the error code. */
const callItself = (port: number) => ({
  command: process.execPath,
  args: [
    '-e',
    `const net = require('node:net');
     const end = (word) => { console.log(word); process.exit(0); };
     const server = net.createServer((s) => s.end()).on('error', (e) => end(e.code));
     server.listen(${port}, '127.0.0.1', () => {
       net.connect(${port}, '127.0.0.1').on('connect', () => end('connected')).on('error', (e) => end(e.code));
     });`,
  ],
});

test('a command calls itself on its listen port, and not without one', async () => {
  const cwd = await tempDir();
  const port = await freePort();
  const open = await run({ cwd, listenPort: port, ...callItself(port) });
  assert.equal(open.output, 'connected\n');
  const shut = await run({ cwd, ...callItself(port) });
  assert.equal(shut.output, 'EPERM\n');
});

test('a listen port opens no other local port', async () => {
  const cwd = await tempDir();
  const other = await listen({ host: '127.0.0.1', port: 0 });
  const listenPort = await freePort();
  assert.equal((await run({ cwd, listenPort, ...dial(other.port) })).output, 'EPERM\n');
  assert.equal((await run({ cwd, listenPort, ...callItself(await freePort()) })).output, 'EPERM\n');
});
