/** What a POST must be before any code acts on it: JSON, from the console's own page, not too big. */
import type { IncomingMessage } from 'node:http';
import { BadRequest, NotAllowed } from '#contracts/api/http.ts';
import { TooLarge } from '../errors/errors.ts';

const MAX_BODY = 64 * 1024;

export async function postedBody(req: IncomingMessage, origin: string): Promise<object> {
  checkPost(req, origin);
  return readBody(req);
}

export function checkPost(req: IncomingMessage, origin: string): void {
  const type = req.headers['content-type']?.split(';')[0]?.trim().toLowerCase();
  if (type !== 'application/json') throw new NotAllowed('Send JSON.');
  if (req.headers.origin !== origin) throw new NotAllowed('This request came from another site.');
}

/** Reads to the end even when too big, so the caller still receives the answer. */
async function readBody(req: IncomingMessage): Promise<object> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size <= MAX_BODY) chunks.push(chunk);
  }
  if (size > MAX_BODY) throw new TooLarge('The request is too large.');
  let body: unknown;
  try {
    body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new BadRequest('The body is not JSON.');
  }
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new BadRequest('The body must be an object.');
  }
  return body;
}
