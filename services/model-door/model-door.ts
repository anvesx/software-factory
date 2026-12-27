/** A proxy on this machine that opens tunnels to the listed model hosts and nothing else. */
import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo, Socket } from 'node:net';
import { connect } from 'node:net';
import { isAllowedHost } from './door/allow.ts';
import { openTunnel, reply } from './door/tunnel.ts';
import { sendGoogleResponse } from './vertex/google-answer.ts';
import { vertexProxy } from './vertex/vertex.ts';
import type { GoogleDoor } from './vertex/vertex-forward.ts';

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
  google?: GoogleDoor;
}): Promise<{ port: number; close(): Promise<void> }> {
  const dial = options.connect ?? connect;
  const clients = new Set<Socket>();
  const google = options.google;

  const server = createServer(async (request, response) => {
    const parsed = URL.parse(
      request.url ?? '',
      `http://localhost:${(server.address() as AddressInfo)?.port}`,
    );
    if (!parsed) {
      response.writeHead(400, { connection: 'close' }).end();
      return;
    }
    if (google && parsed.pathname.startsWith('/gemini/')) {
      const controller = new AbortController();
      response.once('close', () => controller.abort());
      try {
        const answer = await vertexProxy(request, google, options.log, controller.signal);
        await sendGoogleResponse(response, answer);
      } catch {
        if (!response.headersSent) response.writeHead(502).end('Google could not be reached.');
      }
      return;
    }
    const port = Number(parsed.port || 80);
    options.log({ host: parsed.hostname, port, allowed: false });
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
      // Upstreams follow: each is destroyed when its client closes.
      server.close(() => done());
      for (const client of clients) client.destroy();
    });
  return { port, close };
}
