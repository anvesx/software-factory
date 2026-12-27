/** Reads the text of a request. Empty text is always refused. */
import { BadRequest } from '#contracts/api/http.ts';

const MAX_TYPED = 4000;

/** One person's typing. Text that joins many remarks is longer and goes through `written`. */
export function typed(value: unknown): string {
  const text = written(value);
  if (text.length > MAX_TYPED) throw new BadRequest('Keep it to 4,000 characters.');
  return text;
}

export function written(text: unknown): string {
  const trimmed = typeof text === 'string' ? text.trim() : '';
  if (!trimmed) throw new BadRequest('Write something first.');
  return trimmed;
}
