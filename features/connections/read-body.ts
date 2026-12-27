/** Reads one field of a request body, and refuses one that is missing or of the wrong type. */
import { BadRequest } from '#contracts/api/http.ts';

export function readString(body: unknown, key: string): string {
  if (typeof body !== 'object' || body === null)
    throw new BadRequest('Send the request body as an object.');
  const value = (body as Record<string, unknown>)[key];
  if (typeof value !== 'string' || value.length === 0)
    throw new BadRequest(`Send "${key}" as text.`);
  return value;
}

export function readInt(body: unknown, key: string): number {
  if (typeof body !== 'object' || body === null)
    throw new BadRequest('Send the request body as an object.');
  const value = (body as Record<string, unknown>)[key];
  if (typeof value !== 'number' || !Number.isInteger(value))
    throw new BadRequest(`Send "${key}" as an integer.`);
  return value;
}
