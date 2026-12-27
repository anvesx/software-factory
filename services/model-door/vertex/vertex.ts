/** Checks a model request that reached the door, then lets it go on to Google. */
import type { IncomingMessage } from 'node:http';
import { cappedForward } from '../cap/capped-forward.ts';
import type { DoorLine } from '../model-door.ts';
import type { GoogleDoor } from './vertex-forward.ts';
import {
  filterQuery,
  MAX_BODY,
  parsePath,
  readBody,
  reply,
  validAction,
  validModel,
} from './vertex-helpers.ts';

export async function vertexProxy(
  request: IncomingMessage,
  google: GoogleDoor,
  log: (line: DoorLine) => void,
  signal: AbortSignal,
): Promise<Response> {
  if (request.method !== 'POST') return reply(403, 'only POST allowed');
  const [path = '', query = ''] = (request.url ?? '').split('?');
  const parsed = parsePath(path);
  if (!parsed) return reply(403, 'invalid path');
  if (!validModel(parsed.model)) return reply(403, 'invalid model name');
  if (!validAction(parsed.action)) return reply(403, 'invalid action');
  if (Number(request.headers['content-length'] ?? 0) > MAX_BODY) {
    return reply(413, 'body too large');
  }
  const body = await readBody(request);
  if (body.length > MAX_BODY) return reply(413, 'body too large');
  return cappedForward({ ...parsed, query: filterQuery(query), body, signal }, google, log);
}
