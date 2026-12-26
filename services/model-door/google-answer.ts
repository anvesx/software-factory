/** Sends a Google response to the client, streaming it properly. */
import type { ServerResponse } from 'node:http';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

export async function sendGoogleResponse(
  response: ServerResponse,
  answer: Response,
): Promise<void> {
  const headers = new Headers();
  const contentType = answer.headers.get('content-type');
  if (contentType) headers.set('content-type', contentType);
  response.writeHead(answer.status, Object.fromEntries(headers));
  if (!answer.body) {
    response.end();
    return;
  }
  await pipeline(Readable.fromWeb(answer.body as import('stream/web').ReadableStream), response);
}
