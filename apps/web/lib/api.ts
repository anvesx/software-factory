/** Small typed client for the Company OS same-origin API. */
import type { ApiError as Refusal } from '#contracts/api/console.ts';
import { leaveToSignIn } from './sign-in/return-path.ts';

export class ApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  const body = (await response.json().catch(() => ({}))) as T & Partial<Refusal>;
  if (response.status === 401) leaveToSignIn();
  if (!response.ok) throw new ApiError(body.error ?? 'The request failed.', response.status);
  return body;
}
