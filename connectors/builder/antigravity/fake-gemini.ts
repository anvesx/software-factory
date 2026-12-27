/** Test set-up: a stand-in for Gemini. `plan[n]` is the reply once the model has seen n tool results. */
import { once } from 'node:events';
import { createServer } from 'node:http';
import type { TestContext } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';

export type Part = Record<string, unknown>;
type Body = { contents?: { parts?: Part[] }[] };

export async function startFakeGemini(t: TestContext, plan: Part[][], thinkMs = 0) {
  const asked: { url: string; body: string }[] = [];
  const server = createServer((request, response) =>
    handleRequest({ request, response, plan, thinkMs, asked }),
  );
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('The stand-in has no port');
  return { port: address.port, asked };
}

type RequestCtx = {
  request: import('node:http').IncomingMessage;
  response: import('node:http').ServerResponse;
  plan: Part[][];
  thinkMs: number;
  asked: { url: string; body: string }[];
};

async function handleRequest(ctx: RequestCtx): Promise<void> {
  let body = '';
  for await (const chunk of ctx.request.setEncoding('utf8')) body += chunk;
  ctx.asked.push({ url: ctx.request.url ?? '', body });
  const { contents = [] }: Body = body ? JSON.parse(body) : {};
  const results = contents.flatMap((c) => c.parts ?? []).filter((p) => p.functionResponse);
  const content = { role: 'model', parts: ctx.plan[results.length] ?? [{ text: 'done' }] };
  const answer = JSON.stringify({
    candidates: [{ content, finishReason: 'STOP', index: 0 }],
    usageMetadata: { promptTokenCount: 1, candidatesTokenCount: 1, totalTokenCount: 2 },
  });
  const streams = ctx.request.url?.includes(':streamGenerateContent');
  await sleep(ctx.thinkMs);
  ctx.response.writeHead(200, {
    'content-type': streams ? 'text/event-stream' : 'application/json',
  });
  ctx.response.end(streams ? `data: ${answer}\r\n\r\n` : answer);
}

/** The names of the tools a request offers the model. */
export function offeredTools(body = '{}'): string[] {
  const { tools = [] }: { tools?: { functionDeclarations?: { name: string }[] }[] } =
    JSON.parse(body);
  return tools
    .flatMap((tool) => tool.functionDeclarations ?? [])
    .map(({ name }) => name)
    .sort();
}

// Re-export tool calls for backward compatibility
export {
  createFile,
  editLineOne,
  findByName,
  listFolder,
  search,
  viewFile,
} from './tool-calls.ts';
