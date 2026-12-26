/** Helper functions for Vertex AI proxy: parsing, validation, and body reading. */
import type { IncomingMessage } from 'node:http';

export const MAX_BODY = 20 * 1024 * 1024;

export function parsePath(path: string): { model: string; action: string } | null {
  const match = /^\/gemini\/v1beta\/models\/([^:/]+):(.+)$/.exec(path);
  if (!match?.[1] || !match[2]) return null;
  return { model: match[1], action: match[2] };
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
