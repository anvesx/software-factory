/** Helper functions for Vertex AI proxy: parsing, validation, and body reading. */
import type { IncomingMessage } from 'node:http';

export const MAX_BODY = 20 * 1024 * 1024;

export function parsePath(
  path: string,
): { model: string; action: string; callId: string | null } | null {
  const match = /^\/gemini(?:\/calls\/([^/]+))?\/v1beta\/models\/([^:/]+):(.+)$/.exec(path);
  if (!match?.[2] || !match[3]) return null;
  const callId = match[1] ?? null;
  if (callId !== null && !isUuid(callId)) return null;
  return { model: match[2], action: match[3], callId };
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export function filterQuery(query: string): string {
  if (!query) return '';
  const params = new URLSearchParams(query);
  params.delete('key');
  return params.toString();
}

export function validAction(action: string): boolean {
  return action === 'generateContent' || action === 'streamGenerateContent';
}

export function validModel(name: string): boolean {
  if (!/^[a-z0-9.-]+$/.test(name)) return false;
  return !name.split('').every((c) => c === '.');
}

export async function readBody(request: IncomingMessage): Promise<Uint8Array> {
  const chunks: Uint8Array[] = [];
  let total = 0;
  for await (const chunk of request) {
    chunks.push(chunk);
    total += chunk.length;
    if (total > MAX_BODY) break;
  }
  const result = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}

export function reply(status: number, text: string): Response {
  return new Response(text, { status, headers: { 'content-type': 'text/plain' } });
}
