/** Validates the untrusted body and text of a new chat message. */

import { BadRequest } from '#contracts/api/http.ts';
import type { NewMessage } from '#contracts/api/workspace/chat.ts';

export function checkedText(value: string, rejectsSecret: (text: string) => boolean): string {
  const text = value.trim();
  if (!text) throw new BadRequest('Write something first.');
  if (text.length > 4000) throw new BadRequest('Keep it to 4,000 characters.');
  if (rejectsSecret(text)) throw new BadRequest('Do not send secrets in chat.');
  return text;
}

export function messageIn(body: unknown): NewMessage {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new BadRequest('Request is invalid.');
  }
  const value = body as Record<string, unknown>;
  const allowed = ['clientId', 'text', 'mode', 'planHash'];
  if (Object.keys(value).some((key) => !allowed.includes(key)) || !valid(value)) {
    throw new BadRequest('Request is invalid.');
  }
  return value as NewMessage;
}

function valid(value: Record<string, unknown>): boolean {
  const modes = ['steer', 'question', 'answer', 'saved'];
  return (
    typeof value.clientId === 'string' &&
    /^[0-9a-f]{8}-/i.test(value.clientId) &&
    typeof value.text === 'string' &&
    typeof value.mode === 'string' &&
    modes.includes(value.mode) &&
    (value.mode !== 'question' || typeof value.planHash === 'string')
  );
}
