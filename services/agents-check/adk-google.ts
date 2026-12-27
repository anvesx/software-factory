/** Test set-up: a stand-in for Google's model service behind the real model door. */
import { once } from 'node:events';
import type { Server } from 'node:http';
import { createServer } from 'node:http';
import type { TestContext } from 'node:test';
import { memorySpending } from '#services/model-door/cap/spending-rig.ts';
import { startModelDoor } from '#services/model-door/model-door.ts';

export type Part = Record<string, unknown>;
type Asked = { url: string; headers: Record<string, unknown>; body: string };

/** `reply` gets the number of tool results the model has seen so far. */
export async function startGoogle(
  t: TestContext,
  reply: (results: number) => Part[],
  spending = memorySpending(),
) {
  const asked: Asked[] = [];
  const server = createServer(async (request, response) => {
    let body = '';
    for await (const chunk of request.setEncoding('utf8')) body += chunk;
    asked.push({ url: request.url ?? '', headers: request.headers, body });
    const contents: { parts?: Part[] }[] = JSON.parse(body).contents;
    const results = contents.flatMap((c) => c.parts ?? []).filter((p) => p.functionResponse);
    const content = { role: 'model', parts: reply(results.length) };
    const answer = JSON.stringify({ candidates: [{ content, finishReason: 'STOP', index: 0 }] });
    const streams = request.url?.includes(':streamGenerateContent');
    response.writeHead(200, {
      'content-type': streams ? 'text/event-stream' : 'application/json',
    });
    response.end(streams ? `data: ${answer}\r\n\r\n` : answer);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${serverPort(server)}`;
  const door = await startModelDoor({
    allowedHosts: [],
    port: 0,
    log: () => undefined,
    google: {
      project: 'test-project',
      location: 'global',
      spending,
      token: async () => 'real-token',
      fetch: (url, init) => fetch(base + new URL(String(url)).pathname, init),
    },
  });
  t.after(async () => {
    await door.close();
    server.close();
  });
  return { doorPort: door.port, asked };
}

function serverPort(server: Server): number {
  const address = server.address();
  if (!address || typeof address === 'string')
    throw new Error('Google test server has no TCP port');
  return address.port;
}
