/** Helper to check Pulse URL is in allowed list. */
import { BadRequest } from '#contracts/api/http.ts';

export function checkPulseUrl(url: unknown, pulseUrls: string[]): string {
  if (typeof url !== 'string' || !pulseUrls.includes(url))
    throw new BadRequest('Enter a Pulse URL from your allowed list.');
  return url;
}
