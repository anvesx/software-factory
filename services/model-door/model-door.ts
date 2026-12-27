/** A proxy on this machine that opens tunnels to the listed model hosts and nothing else. */
import { once } from 'node:events';
import type { IncomingMessage, Server } from 'node:http';
import { createServer } from 'node:http';
import type { AddressInfo, Socket } from 'node:net';
import { connect } from 'node:net';
import { isAllowedHost } from './door/allow.ts';
import { openTunnel, reply } from './door/tunnel.ts';
import { answerModelHttp } from './vertex/vertex-door.ts';
import type { GoogleDoor } from './vertex/vertex-forward.ts';

export interface DoorLine {
  host: string;
  port: number;
  allowed: boolean;
}

type ModelDoorOptions = {
  allowedHosts: string[];
  port: number;
  log: (line: DoorLine) => void;
  connect?: (port: number, host: string) => Socket;
  google?: GoogleDoor;
};

export async function startModelDoor(
  options: ModelDoorOptions,
): Promise<{ port: number; close(): Promise<void> }> {
  const dial = options.connect ?? connect;
  const clients = new Set<Socket>();
  const http = { options, port: 0 };
  const server = createServer(answerModelHttp.bind(null, http));
  server.on('connection', trackClient.bind(null, clients));
  server.on('connect', connectTunnel.bind(null, { options, dial }));
  server.listen(options.port, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  http.port = port;
  return { port, close: closeDoor.bind(null, server, clients) };
}

function trackClient(clients: Set<Socket>, socket: Socket): void {
  clients.add(socket);
  socket.once('close', () => clients.delete(socket));
}

function connectTunnel(
  context: { options: ModelDoorOptions; dial: (port: number, host: string) => Socket },
  request: IncomingMessage,
  client: Socket,
  head: Buffer,
): void {
  const target = request.url ?? '';
  const parts = /^(.*):(\d+)$/.exec(target);
  const host = (parts?.[1] ?? target).toLowerCase();
  const port = Number(parts?.[2] ?? 0);
  const allowed = port === 443 && isAllowedHost(host, context.options.allowedHosts);
  context.options.log({ host, port, allowed });
  if (!allowed) {
    reply(client, '403 Forbidden');
    return;
  }
  openTunnel(client, context.dial(port, host), head);
}

function closeDoor(server: Server, clients: Set<Socket>): Promise<void> {
  return new Promise((done) => {
    // Upstreams follow: each is destroyed when its client closes.
    server.close(() => done());
    for (const client of clients) client.destroy();
  });
}
