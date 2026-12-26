/** Type-safe body reading with validation, throwing BadRequest on any failure. */
import { BadRequest } from '#contracts/api/http.ts';

export function readString(body: unknown, key: string): string {
  if (typeof body !== 'object' || body === null) throw new BadRequest();
  const value = (body as Record<string, unknown>)[key];
  if (typeof value !== 'string' || value.length === 0) throw new BadRequest();
  return value;
}

export function readInt(body: unknown, key: string): number {
  if (typeof body !== 'object' || body === null) throw new BadRequest();
  const value = (body as Record<string, unknown>)[key];
  if (typeof value !== 'number' || !Number.isInteger(value)) throw new BadRequest();
  return value;
}
