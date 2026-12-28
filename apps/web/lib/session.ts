/** Session data is shared by all web screens through SWR. */
'use client';
import useSWR from 'swr';
import type { SessionView } from '#contracts/api/console.ts';
import { api } from './api';
import { goToSignIn } from './sign-in/return-path';

const sessionKey = '/api/session';

/** Folders and threads are made and changed only by roles that may start work. */
export function useCanStart() {
  return Boolean(useSession().view?.allowed.includes('start'));
}

export function useSession() {
  const result = useSWR(sessionKey, loadSession, { revalidateOnFocus: true });
  return { ...result, view: result.data, offline: Boolean(result.error) };
}

function loadSession() {
  return api<SessionView>(sessionKey);
}

export async function signOut() {
  await api<{ ok: true }>('/auth/end', { method: 'POST', body: '{}' });
  goToSignIn();
}
