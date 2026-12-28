/** The rules a Google id token's claims must meet before anybody is signed in. */
import { LoginRefused } from '#contracts/ports/accounts/login.ts';
import type { GoogleSettings } from '../settings.ts';

const ISSUERS: unknown[] = ['https://accounts.google.com', 'accounts.google.com'];

export type Claims = Record<string, unknown>;

export function checkClaims(claims: Claims, nonce: string, settings: GoogleSettings): void {
  checkIssuedForUs(claims, settings.clientId);
  checkNotExpired(claims, settings.now());
  checkAccount(claims, settings.allowedDomain);
  checkNonce(claims, nonce);
}

function checkIssuedForUs(claims: Claims, clientId: string): void {
  if (!ISSUERS.includes(claims.iss)) throw new LoginRefused('wrong issuer');
  if (claims.aud !== clientId) throw new LoginRefused('wrong audience');
}

function checkNotExpired(claims: Claims, now: Date): void {
  const seconds = now.getTime() / 1000;
  if (!(typeof claims.exp === 'number' && seconds < claims.exp)) {
    throw new LoginRefused('the id token has expired');
  }
}

function checkAccount(claims: Claims, allowedDomain: string | undefined): void {
  // Google's documentation shows this as a boolean in one place and a string in another.
  if (claims.email_verified !== true && claims.email_verified !== 'true') {
    throw new LoginRefused('the email address is not verified');
  }
  if (allowedDomain && claims.hd !== allowedDomain) {
    throw new LoginRefused('the account is not in the allowed domain');
  }
}

/** The nonce ties the token to this one sign-in, so a stolen token cannot be used again. */
function checkNonce(claims: Claims, nonce: string): void {
  if (typeof claims.nonce !== 'string' || !claims.nonce) {
    throw new LoginRefused('the id token has no nonce');
  }
  if (claims.nonce !== nonce) throw new LoginRefused('the nonce does not match');
}
