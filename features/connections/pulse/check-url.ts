/** Refuses a Pulse address that is not on the allowed list, so a token is never sent elsewhere. */
import { BadRequest } from '#contracts/api/http.ts';

export function checkPulseUrl(url: unknown, pulseUrls: string[]): string {
  if (typeof url !== 'string' || !pulseUrls.includes(url))
    throw new BadRequest('Enter a Pulse URL from your allowed list.');
  return url;
}
