/** Sends a checked model request to Vertex AI with the real Google token. */
import type { Spending } from '#contracts/ports/spending.ts';
import type { DoorLine } from './model-door.ts';
import { reply } from './vertex-helpers.ts';

export interface GoogleDoor {
  project: string;
  location: string;
  spending: Spending;
  token: (fresh?: boolean) => Promise<string>;
  fetch?: (url: string | URL | Request, init?: RequestInit) => Promise<Response>;
}

export interface ModelRequest {
  model: string;
  action: string;
  query: string;
  body: Uint8Array;
  signal: AbortSignal;
}

/** gcloud could not give a token. Its own message stays out of the answer. */
class NoToken extends Error {}

export async function forward(
  request: ModelRequest,
  google: GoogleDoor,
  log: (line: DoorLine) => void,
): Promise<{ answer: Response; free: boolean }> {
  const host = googleHost(google.location);
  log({ host, port: 443, allowed: true });
  const url = modelUrl(host, google, request);
  try {
    const answer = await send(url, request, google, await tokenFrom(google, false));
    if (answer.status !== 401) return { answer, free: freeCall(answer) };
    await answer.body?.cancel();
    const retry = await send(url, request, google, await tokenFrom(google, true));
    return { answer: retry, free: freeCall(retry) };
  } catch (error) {
    if (error instanceof NoToken)
      return { answer: reply(502, 'Run gcloud auth login, then try again.'), free: true };
    const free = isFreeError(error);
    return { answer: reply(502, 'Google could not be reached.'), free };
  }
}

function freeCall(response: Response): boolean {
  return response.status < 200 || response.status >= 300;
}

function isFreeError(error: unknown): boolean {
  if (error instanceof TypeError && error.message === 'fetch failed') {
    const code = (error.cause as { code?: string })?.code;
    return code === 'ECONNREFUSED' || code === 'ENOTFOUND' || code === 'EAI_AGAIN';
  }
  return false;
}

function googleHost(location: string): string {
  return location === 'global'
    ? 'aiplatform.googleapis.com'
    : `${location}-aiplatform.googleapis.com`;
}

function modelUrl(host: string, google: GoogleDoor, request: ModelRequest): string {
  const place = `projects/${google.project}/locations/${google.location}`;
  const url = `https://${host}/v1/${place}/publishers/google/models/${request.model}:${request.action}`;
  return request.query ? `${url}?${request.query}` : url;
}

async function tokenFrom(google: GoogleDoor, fresh: boolean): Promise<string> {
  try {
    return await (fresh ? google.token(true) : google.token());
  } catch {
    throw new NoToken();
  }
}

function send(
  url: string,
  request: ModelRequest,
  google: GoogleDoor,
  token: string,
): Promise<Response> {
  return (google.fetch ?? fetch)(url, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: Buffer.from(request.body),
    signal: request.signal,
  });
}
