/** Access data: what each role may do, from the server's own rules. */
'use client';
import useSWR from 'swr';
import type { AccessView } from '#contracts/api/admin.ts';
import { get } from '../client';

const key = '/api/access';

export function useAccess() {
  return useSWR(key, () => get<AccessView>(key), { revalidateOnFocus: false });
}
