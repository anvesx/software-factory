/** Turns a thrown error into the status and the one sentence the caller may see. */
import type { ServerResponse } from 'node:http';
import { BadCard, PulseFailed } from '#connectors/ticket-source/pulse/pulse-tickets.ts';
import { BadRequest, ConnectionBusy, NotAllowed, NotFound } from '#contracts/api/http.ts';
import { NotConnected } from '#contracts/ports/accounts/connections.ts';
import { GitHubRefused } from '#contracts/ports/accounts/github-account.ts';
import { LoginRefused } from '#contracts/ports/accounts/login.ts';
import { LastAdmin, NoSuchPerson, PersonExists } from '#contracts/ports/accounts/people.ts';
import { PulseRefused } from '#contracts/ports/accounts/pulse-account.ts';
import { RepoNotConnected } from '#contracts/ports/accounts/repos.ts';
import { RunExists, StaleRun } from '#contracts/ports/work/run-store.ts';
import { IllegalMove } from '#packages/run-moves/move.ts';
import { errorPage } from './error-page.ts';

export class SignedOut extends Error {
  override readonly name = 'SignedOut';
}

export class TooLarge extends Error {
  override readonly name = 'TooLarge';
}

const STATUSES = [
  [BadRequest, 400],
  [SignedOut, 401],
  [NotAllowed, 403],
  [LoginRefused, 403],
  [NotFound, 404],
  [StaleRun, 409],
  [RunExists, 409],
  [IllegalMove, 409],
  [TooLarge, 413],
  [PersonExists, 409],
  [LastAdmin, 409],
  [NoSuchPerson, 404],
  [NotConnected, 409],
  [RepoNotConnected, 404],
  [ConnectionBusy, 409],
  [BadCard, 422],
  [PulseFailed, 502],
  [PulseRefused, 422],
  [GitHubRefused, 422],
] as const;

/** The console takes an empty answer for a broken one, so a route with nothing to say says ok. */
const DONE = { ok: true };

export function sendError(res: ServerResponse, error: unknown, asPage: boolean): void {
  const known = STATUSES.find(([type]) => error instanceof type)?.[1];
  if (!known) console.error(error);
  const status = known ?? 500;
  const message = known ? (error as Error).message : 'Something went wrong';
  if (asPage) {
    res.writeHead(status, { 'content-type': 'text/html; charset=utf-8' }).end(errorPage(message));
  } else {
    sendJson(res, status, { error: message });
  }
}

export function sendJson(res: ServerResponse, status: number, value: unknown): void {
  const body = JSON.stringify(value === undefined ? DONE : value);
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' }).end(body);
}
