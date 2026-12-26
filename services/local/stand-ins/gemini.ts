/** Stands in for Gemini on Vertex AI. It answers by what the prompt asks. */
import { answerTo } from '../fake-agent.ts';

export const GEMINI_TOKEN = 'gemini-token';

type Asked = { contents?: { parts?: { text?: string }[] }[] };

const promptOf = ({ contents = [] }: Asked) =>
  contents.flatMap(({ parts = [] }) => parts.map(({ text = '' }) => text)).join('\n');

export function gemini() {
  const paths: string[] = [];

  async function answer(request: Request, url: URL): Promise<Response> {
    if (request.headers.get('authorization') !== `Bearer ${GEMINI_TOKEN}`) {
      return Response.json({ error: { code: 401, message: 'No sign-in' } }, { status: 401 });
    }
    paths.push(url.pathname);
    const text = answerTo(promptOf(await request.json()));
    const content = { role: 'model', parts: [{ text }] };
    const reply = { candidates: [{ content, finishReason: 'STOP', index: 0 }] };
    if (!url.pathname.endsWith(':streamGenerateContent')) return Response.json(reply);
    const headers = { 'content-type': 'text/event-stream' };
    return new Response(`data: ${JSON.stringify(reply)}\r\n\r\n`, { headers });
  }

  return { answer, paths };
}
