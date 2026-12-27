/** Which hosts the door may open a tunnel to. */
import { isIP } from 'node:net';

/** `host` must already be lower case. IP addresses are refused so the name check holds. */
export function isAllowedHost(host: string, allowedHosts: string[]): boolean {
  // Only plain name characters: `evil.net/.example.com` must not pass the suffix check.
  if (isIP(host) !== 0 || !/^[a-z0-9_-]+(\.[a-z0-9_-]+)*$/.test(host)) return false;
  return allowedHosts.some((entry) => {
    const listed = entry.toLowerCase();
    return listed.startsWith('*.') ? host.endsWith(listed.slice(1)) : host === listed;
  });
}
