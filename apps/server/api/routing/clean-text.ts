/** Refuses text that Postgres cannot keep: a NUL, or half of a character. One check for every route. */
import { BadRequest } from '#contracts/api/http.ts';

export function checkText(value: unknown): void {
  if (typeof value === 'string' && !isClean(value)) {
    throw new BadRequest('The request holds a character that is not allowed.');
  }
  if (typeof value !== 'object' || value === null) return;
  for (const [key, inside] of Object.entries(value)) {
    checkText(key);
    checkText(inside);
  }
}

function isClean(text: string): boolean {
  return !text.includes('\0') && text.isWellFormed();
}
