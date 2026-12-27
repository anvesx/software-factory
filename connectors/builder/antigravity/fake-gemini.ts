/** Test set-up: a stand-in for Gemini. `plan[n]` is the reply once the model has seen n tool results. */
import { once } from 'node:events';
import { createServer } from 'node:http';
import type { TestContext } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';

export type Part = Record<string, unknown>;
type Body = { contents?: { parts?: Part[] }[] };

export async function startFakeGemini(t: TestContext, plan: Part[][], thinkMs = 0) {
  const asked: { url: string; body: string }[] = [];
  const server = createServer(async (request, response) => {
    let body = '';
    for await (const chunk of request.setEncoding('utf8')) body += chunk;
    asked.push({ url: request.url ?? '', body });
    const { contents = [] }: Body = body ? JSON.parse(body) : {};
    const results = contents.flatMap((c) => c.parts ?? []).filter((part) => part.functionResponse);
    const content = { role: 'model', parts: plan[results.length] ?? [{ text: 'done' }] };
    const answer = JSON.stringify({
      candidates: [{ content, finishReason: 'STOP', index: 0 }],
      usageMetadata: { promptTokenCount: 1, candidatesTokenCount: 1, totalTokenCount: 2 },
    });
    const streams = request.url?.includes(':streamGenerateContent');
    const type = streams ? 'text/event-stream' : 'application/json';
    await sleep(thinkMs);
    response.writeHead(200, { 'content-type': type });
    response.end(streams ? `data: ${answer}\r\n\r\n` : answer);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('The stand-in has no port');
  return { port: address.port, asked };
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

const words = { Instruction: 'x', Description: 'x', toolAction: 'x', toolSummary: 'x' };
const call = (name: string, args: Part): Part[] => [
  { functionCall: { name, args: { ...words, ...args } } },
];
/** The tool calls the SDK knows, as the model would send them. */
export const createFile = (file: string, text: string) =>
  call('write_to_file', {
    TargetFile: file,
    CodeContent: text,
    Overwrite: true,
    IsArtifact: false,
  });
export const viewFile = (file: string) => call('view_file', { AbsolutePath: file });
export const editLineOne = (file: string, from: string, to: string) =>
  call('replace_file_content', {
    TargetFile: file,
    StartLine: 1,
    EndLine: 1,
    TargetContent: from,
    ReplacementContent: to,
    AllowMultiple: false,
  });
export const search = (folder: string, text: string) =>
  call('grep_search', { SearchPath: folder, Query: text, MatchPerLine: true });
export const listFolder = (folder: string) => call('list_dir', { DirectoryPath: folder });
export const findByName = (folder: string, pattern: string) =>
  call('find_by_name', { SearchDirectory: folder, Pattern: pattern });
