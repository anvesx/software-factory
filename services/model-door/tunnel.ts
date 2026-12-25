/** Joins a client to its upstream, so that when either side breaks both close. */
import type { Socket } from 'node:net';
import { pipeline } from 'node:stream';

export function reply(client: Socket, status: string): void {
  // A client may already be gone; its error needs a listener or it stops the process.
  client.on('error', () => client.destroy());
  client.end(`HTTP/1.1 ${status}\r\nContent-Length: 0\r\nConnection: close\r\n\r\n`);
}

export function openTunnel(client: Socket, upstream: Socket, head: Buffer): void {
  const unreachable = () => reply(client, '502 Bad Gateway');
  const gaveUp = () => upstream.destroy();
  upstream.once('error', unreachable);
  client.on('error', gaveUp);
  client.once('close', gaveUp);
  upstream.once('connect', () => {
    upstream.off('error', unreachable);
    client.write('HTTP/1.1 200 Connection Established\r\n\r\n');
    if (head.length > 0) upstream.write(head);
    // The door has no one to tell about a broken tunnel: pipeline has already closed both sides.
    const broken = () => {};
    pipeline(client, upstream, broken);
    pipeline(upstream, client, broken);
  });
}
