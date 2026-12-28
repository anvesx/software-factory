/** Input validation and owner scoping used by the private thread routes. */
import type { Me } from '#contracts/api/console.ts';
import { BadRequest, NotFound } from '#contracts/api/http.ts';
import type { OwnerScope } from '#contracts/ports/work/folders.ts';
import type { ThreadsDeps } from './routes-types.ts';

export function scope(deps: ThreadsDeps, ownerId: string): OwnerScope {
  return { customerId: deps.customerId, ownerId };
}

export function required(value: unknown, name: string): string {
  if (typeof value !== 'string' || !value) throw new BadRequest(`${name} is required.`);
  return value;
}

export function strict<T>(body: unknown, keys: string[]): T {
  if (!body || typeof body !== 'object' || Array.isArray(body))
    throw new BadRequest('Request is invalid.');
  if (Object.keys(body).some((key) => !keys.includes(key)))
    throw new BadRequest('Request is invalid.');
  return body as T;
}

export function titleIn(value: unknown): string {
  return named(value, 120, 'Title');
}

function named(value: unknown, max: number, name: string): string {
  const text = typeof value === 'string' ? value.trim() : '';
  const control = [...text].some((char) => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127);
  if (!text || text.length > max || control)
    throw new BadRequest(`${name} must be 1 to ${max} characters.`);
  return text;
}

export function folderNameIn(value: unknown): string {
  return named(value, 80, 'Folder name');
}

/** The run a person may open: their own, or any of the customer's when they can approve it. */
export async function ownRun(deps: ThreadsDeps, me: Me, id: string) {
  const run = await deps.store.get(id);
  const theirs = run?.ownerId === me.id || deps.allows(me.role, 'approve-plan');
  if (!run || run.customerId !== deps.customerId || !theirs)
    throw new NotFound('There is no such run.');
  return run;
}
