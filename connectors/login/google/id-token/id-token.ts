/** Checks a Google id token and says who it names. */
import type { Person } from '#contracts/ports/accounts/login.ts';
import { LoginRefused } from '#contracts/ports/accounts/login.ts';
import type { GoogleSettings } from '../settings.ts';
import type { Claims } from './claims.ts';
import { checkClaims } from './claims.ts';
import { checkSignature } from './signature.ts';

export async function readIdToken(
  token: string,
  nonce: string,
  settings: GoogleSettings,
): Promise<Person> {
  await checkSignature(token, settings.fetch);
  const claims = readClaims(token);
  checkClaims(claims, nonce, settings);
  return toPerson(claims);
}

function readClaims(token: string): Claims {
  const [, body = ''] = token.split('.');
  return JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
}

function toPerson({ sub, email, name }: Claims): Person {
  if (typeof sub !== 'string' || !sub) throw new LoginRefused('the id token has no subject');
  if (typeof email !== 'string' || !email) throw new LoginRefused('the id token has no email');
  // Google does not promise a name.
  return {
    subject: sub,
    email: email.toLowerCase(),
    name: typeof name === 'string' && name ? name : email,
  };
}
