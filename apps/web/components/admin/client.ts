/** Shared request helpers for the admin screens. */
'use client';
import { mutate } from 'swr';
import { ApiError, api } from '@/lib/api';

export function post<T = { ok: true }>(path: string, body: object = {}) {
  return api<T>(path, { method: 'POST', body: JSON.stringify(body) });
}

export function get<T>(path: string) {
  return api<T>(path);
}

/** The sentence to show. A 401 goes to sign-in and a 403 refetches the session. */
export function explain(error: unknown): string {
  if (error instanceof ApiError) react(error.status);
  return error instanceof Error ? error.message : 'The request failed.';
}

function react(status: number) {
  if (status === 401) window.location.assign('/signin');
  if (status === 403) void mutate('/api/session');
}
