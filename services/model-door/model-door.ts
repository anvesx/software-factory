/** A proxy on this machine that opens tunnels to the listed model hosts and nothing else. */
import { once } from 'node:events';
import { createServer } from 'node:http';
import { type AddressInfo, connect, type Socket } from 'node:net';
import { isAllowedHost } from './allow.ts';
import { openTunnel, reply } from './tunnel.ts';

export interface DoorLine {
  host: string;
  port: number;
  allowed: boolean;
}

export async function startModelDoor(options: {
  allowedHosts: string[];
  port: number;
  log: (line: DoorLine) => void;
  connect?: (port: number, host: string) => Socket;
}): Promise<{ port: number; close(): Promise<void> }> {
  const dial = options.connect ?? connect;
  const clients = new Set<Socket>();

  const server = createServer((request, response) => {
    const url = URL.parse(request.url ?? '');
    const port = Number(url?.port || 80);
    options.log({ host: url?.hostname ?? '', port, allowed: false });
    response.writeHead(403, { connection: 'close' }).end();
  });
  server.on('connection', (socket) => {
    clients.add(socket);
    socket.once('close', () => clients.delete(socket));
  });
  server.on('connect', (request, client: Socket, head: Buffer) => {
    const target = request.url ?? '';
    const parts = /^(.*):(\d+)$/.exec(target);
    const host = (parts?.[1] ?? target).toLowerCase();
    const port = Number(parts?.[2] ?? 0);
    const allowed = port === 443 && isAllowedHost(host, options.allowedHosts);
    options.log({ host, port, allowed });
    if (!allowed) return reply(client, '403 Forbidden');
    openTunnel(client, dial(port, host), head);
  });

  server.listen(options.port, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  const close = () =>
    new Promise<void>((done) => {
      server.close(() => done());
      // Upstreams follow: each is destroyed when its client closes.
      for (const client of clients) client.destroy();
    });
  return { port, close };
}
