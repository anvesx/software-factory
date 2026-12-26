/** Compares an address with a route's path, where a part like `:id` takes any text. */
import { BadRequest } from '#contracts/api/http.ts';

export function matchPath(pattern: string, pathname: string): Record<string, string> | null {
  const wanted = pattern.split('/');
  const given = pathname.split('/');
  const fits = (part: string, i: number) => (part.startsWith(':') ? given[i] : part === given[i]);
  if (wanted.length !== given.length || !wanted.every(fits)) return null;
  try {
    const values = wanted.flatMap((part, i) =>
      part.startsWith(':') ? [[part.slice(1), decodeURIComponent(given[i] ?? '')]] : [],
    );
    return Object.fromEntries(values);
  } catch {
    throw new BadRequest('The address is not valid.');
  }
}
