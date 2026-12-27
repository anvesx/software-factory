/** Test set-up: a door in front of a local echo server, and a raw proxy client. */
import { once } from 'node:events';
import type { AddressInfo, Socket } from 'node:net';
import { connect, createServer } from 'node:net';
import type { TestContext } from 'node:test';
import type { DoorLine } from '../model-door.ts';
import { startModelDoor } from '../model-door.ts';

export async function openDoor(t: TestContext, allowedHosts: string[], upstreamPort?: number) {
  const { echo, echoPort } = await openEcho();
  const lines: DoorLine[] = [];
  const dialled: string[] = [];
  const upstreams: Socket[] = [];
  const door = await startModelDoor({
    allowedHosts,
    port: 0,
    log: (line) => lines.push(line),
    connect: (port, host) => {
      dialled.push(`${host}:${port}`);
      const upstream = connect(upstreamPort ?? echoPort, '127.0.0.1');
      upstreams.push(upstream);
      return upstream;
    },
  });
  const clients: Socket[] = [];
  t.after(async () => {
    for (const client of clients) client.destroy();
    await door.close();
    echo.close();
  });
  async function send(head: string) {
    const socket = connect(door.port, '127.0.0.1');
    clients.push(socket);
    socket.on('error', () => {
      // Refusal tests close sockets deliberately and assert the earlier reply.
    });
    socket.write(`${head} HTTP/1.1\r\nHost: x\r\n\r\n`);
    const [reply] = await once(socket, 'data');
    return { socket, status: Number(String(reply).split(' ')[1]) };
  }
  const tunnel = (target: string) => send(`CONNECT ${target}`);
  return { door, send, tunnel, lines, dialled, upstreams };
}

async function openEcho() {
  const echo = createServer((socket) =>
    socket
      .on('error', () => {
        // Broken test clients are expected while tunnel closure is exercised.
      })
      .pipe(socket),
  );
  echo.listen(0, '127.0.0.1');
  await once(echo, 'listening');
  return { echo, echoPort: (echo.address() as AddressInfo).port };
}
