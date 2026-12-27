/** Starts an HTTP server on a port and closes it cleanly. */
import type { Server } from 'node:http';
import { portTaken } from './errors.ts';

export function listen(server: Server, port: number): Promise<void> {
  return new Promise((done, failed) => {
    server.once('error', (error) => failed(portTaken(error, port)));
    server.listen(port, '127.0.0.1', done);
  });
}

export function closeServer(server: Server): Promise<void> {
  return new Promise((done) => {
    server.close(() => done());
    server.closeAllConnections();
  });
}
