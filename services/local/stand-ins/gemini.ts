/** Stands in for Gemini on Vertex AI. It answers by what the prompt asks, and edits when it can. */
import type { Part } from '#connectors/builder/antigravity/fake-gemini.ts';
import { offeredTools } from '#connectors/builder/antigravity/fake-gemini.ts';
import { createFile } from '#connectors/builder/antigravity/tool-calls.ts';
import { answerTo, CHANGED } from '../workers/fake-agent.ts';

export const GEMINI_TOKEN = 'gemini-token';

type Asked = { contents?: { parts?: Part[] }[] };

/** The agent kit tells the model where it works in these words. */
const FOLDER = /Command Working Directory: ([^\\]+)\\n/;

export function gemini() {
  const paths: string[] = [];

  async function answer(request: Request, url: URL): Promise<Response> {
    if (request.headers.get('authorization') !== `Bearer ${GEMINI_TOKEN}`) {
      return Response.json({ error: { code: 401, message: 'No sign-in' } }, { status: 401 });
    }
    paths.push(url.pathname);
    const content = { role: 'model', parts: partsFor(await request.text()) };
    const reply = { candidates: [{ content, finishReason: 'STOP', index: 0 }] };
    if (!url.pathname.endsWith(':streamGenerateContent')) return Response.json(reply);
    const headers = { 'content-type': 'text/event-stream' };
    return new Response(`data: ${JSON.stringify(reply)}\r\n\r\n`, { headers });
  }

  return { answer, paths };
}

/** A builder is offered a tool that writes files, so it gets an edit first and words after it. */
function partsFor(body: string): Part[] {
  const { contents = [] }: Asked = JSON.parse(body);
  const parts = contents.flatMap((content) => content.parts ?? []);
  if (!offeredTools(body).includes('write_to_file')) {
    return [{ text: answerTo(parts.map(({ text = '' }) => text).join('\n')) }];
  }
  if (parts.some((part) => part.functionResponse)) return [{ text: 'Added wave.' }];
  const folder = FOLDER.exec(body)?.[1];
  if (!folder) throw new Error('The builder did not say which folder it works in');
  return createFile(`${folder}/greet.mjs`, CHANGED);
}
