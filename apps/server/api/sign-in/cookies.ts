/** Cookie helpers for sign-in try and session management. */
import type { IncomingMessage } from 'node:http';

export function readCookie(req: IncomingMessage, origin: string, name: string): string | undefined {
  const start = `${fullName(origin, name)}=`;
  const pairs = (req.headers.cookie ?? '').split(';').map((pair) => pair.trim());
  return pairs.find((pair) => pair.startsWith(start))?.slice(start.length);
}

/** With __Host- no other subdomain can plant the cookie. Browsers refuse the prefix over http. */
function fullName(origin: string, name: string): string {
  return isHttps(origin) ? `__Host-${name}` : name;
}

export function isHttps(origin: string): boolean {
  return origin.startsWith('https:');
}

export function cookie(origin: string, name: string, value: string, maxAge?: number): string {
  const secure = isHttps(origin) ? '; Secure' : '';
  const expired = value === '' ? '; Max-Age=0' : '';
  const age = maxAge !== undefined ? `; Max-Age=${maxAge}` : '';
  return `${fullName(origin, name)}=${value}; HttpOnly; SameSite=Lax; Path=/${secure}${age}${expired}`;
}
