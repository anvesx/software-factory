/** Turns a thrown error into the status and the one sentence the caller may see. */
import type { ServerResponse } from 'node:http';
import { BadCard, PulseFailed } from '#connectors/ticket-source/pulse/pulse-tickets.ts';
import { BadRequest, NotAllowed, NotFound } from '#contracts/api/http.ts';
import { LoginRefused } from '#contracts/ports/login.ts';
import { RunExists, StaleRun } from '#contracts/ports/run-store.ts';
import { IllegalMove } from '#packages/run-moves/move.ts';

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
  [BadCard, 422],
  [PulseFailed, 502],
] as const;

export function sendJson(res: ServerResponse, status: number, value: unknown): void {
  const body = JSON.stringify(value);
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' }).end(body);
}

/** Sign-in happens by following links, so its refusals are pages a person reads, not JSON. */
export function sendError(res: ServerResponse, error: unknown, asPage: boolean): void {
  const known = STATUSES.find(([type]) => error instanceof type)?.[1];
  if (!known) console.error(error);
  const status = known ?? 500;
  const message = known ? (error as Error).message : 'Something went wrong';
  if (asPage) {
    res.writeHead(status, { 'content-type': 'text/plain; charset=utf-8' }).end(message);
  } else {
    sendJson(res, status, { error: message });
  }
}
