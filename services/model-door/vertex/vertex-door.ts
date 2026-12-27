/** Answers direct HTTP model calls and refuses every other ordinary HTTP request. */
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { DoorLine } from '../model-door.ts';
import { sendGoogleResponse } from './google-answer.ts';
import { vertexProxy } from './vertex.ts';
import type { GoogleDoor } from './vertex-forward.ts';

export type ModelHttpOptions = {
  google?: GoogleDoor;
  log: (line: DoorLine) => void;
};

export async function answerModelHttp(
  context: { options: ModelHttpOptions; port: number },
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> {
  const parsed = URL.parse(request.url ?? '', `http://localhost:${context.port}`);
  if (!parsed) {
    response.writeHead(400, { connection: 'close' }).end();
    return;
  }
  const { google } = context.options;
  if (google && parsed.pathname.startsWith('/gemini/')) {
    return answerGoogle(context.options, request, response, google);
  }
  const port = Number(parsed.port || 80);
  context.options.log({ host: parsed.hostname, port, allowed: false });
  response.writeHead(403, { connection: 'close' }).end();
}

async function answerGoogle(
  options: ModelHttpOptions,
  request: IncomingMessage,
  response: ServerResponse,
  google: GoogleDoor,
): Promise<void> {
  const controller = new AbortController();
  response.once('close', () => controller.abort());
  try {
    const answer = await vertexProxy(request, google, options.log, controller.signal);
    await sendGoogleResponse(response, answer);
  } catch {
    if (!response.headersSent) response.writeHead(502).end('Google could not be reached.');
  }
}
