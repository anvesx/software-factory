/** Checks the page, the search and the cursor a thread list is asked for. */
import { BadRequest } from '#contracts/api/http.ts';

export function pageQuery(query: Record<string, string>) {
  const limit = limitIn(query.limit);
  if (query.q !== undefined && query.q.length > 100)
    throw new BadRequest('Search must be 100 characters or fewer.');
  if (query.cursor !== undefined) cursorIn(query.cursor);
  return {
    limit,
    ...(query.q === undefined ? {} : { q: query.q }),
    ...(query.cursor === undefined ? {} : { cursor: query.cursor }),
  };
}

function limitIn(value: string | undefined): number {
  const limit = value === undefined ? 30 : Number(value);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100)
    throw new BadRequest('Limit must be 1 to 100.');
  return limit;
}

function cursorIn(value: string): void {
  const [at, id] = marksIn(value);
  if (!isSentDate(at) || typeof id !== 'string' || id.includes('\0'))
    throw new BadRequest('Cursor is invalid.');
}

function marksIn(cursor: string): unknown[] {
  try {
    const marks: unknown = JSON.parse(Buffer.from(cursor, 'base64url').toString());
    return Array.isArray(marks) ? marks : [];
  } catch {
    return [];
  }
}

/** Exactly what `toISOString` writes, so no 30 February. Postgres refuses the year 0. */
function isSentDate(value: unknown): boolean {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-/.test(value)) return false;
  const time = Date.parse(value);
  return !Number.isNaN(time) && new Date(time).toISOString() === value;
}
