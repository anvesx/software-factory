/** Audit data: one page of the history, newest first. It keeps the old page on screen while the next loads. */
'use client';
import useSWR from 'swr';
import type { AuditView } from '#contracts/api/admin.ts';
import { AUDIT_PAGE_SIZE } from '#contracts/api/admin.ts';
import { get } from '../client';

const options = { revalidateOnFocus: false, keepPreviousData: true };

export function useAudit(page: number) {
  const key = `/api/audit?limit=${AUDIT_PAGE_SIZE}&offset=${page * AUDIT_PAGE_SIZE}`;
  return useSWR(key, (path: string) => get<AuditView>(path), options);
}
