/** Test set-up for streamed model answers and interrupted clients. */
import { once } from 'node:events';
import type { RequestListener } from 'node:http';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { TestContext } from 'node:test';
import { memorySpending } from '../cap/spending-rig.ts';
import { startModelDoor } from '../model-door.ts';

const MODEL = '/gemini/v1beta/models/gemini-3.5-flash:generateContent';

export async function open(t: TestContext, google: RequestListener) {
  const server = createServer(google).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const upstream = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
  const door = await startModelDoor({
    allowedHosts: [],
    port: 0,
    log: () => {
      // Stream tests do not inspect connection records.
    },
    google: {
      project: 'p1',
      location: 'global',
      spending: memorySpending(),
      token: async () => 'token',
      fetch: (_url, init) => fetch(upstream, init),
    },
  });
  t.after(async () => {
    await door.close();
    server.closeAllConnections();
    server.close();
  });
  const post = (signal?: AbortSignal) =>
    fetch(`http://127.0.0.1:${door.port}${MODEL}`, {
      method: 'POST',
      body: '{}',
      signal: signal ?? null,
    });
  return { post, port: door.port };
}
