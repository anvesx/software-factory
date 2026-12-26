/** Cookie helpers for sign-in try and session management. */
import type { IncomingMessage } from 'node:http';

export function readCookie(req: IncomingMessage, name: string): string | undefined {
  const pairs = (req.headers.cookie ?? '').split(';').map((pair) => pair.trim());
  return pairs.find((pair) => pair.startsWith(`${name}=`))?.slice(name.length + 1);
}

export function cookie(origin: string, name: string, value: string, maxAge?: number): string {
  const secure = origin.startsWith('https:') ? '; Secure' : '';
  const expired = value === '' ? '; Max-Age=0' : '';
  const age = maxAge !== undefined ? `; Max-Age=${maxAge}` : '';
  return `${name}=${value}; HttpOnly; SameSite=Lax; Path=/${secure}${age}${expired}`;
}
