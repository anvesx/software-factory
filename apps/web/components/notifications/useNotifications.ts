/** The person's newest notifications, refreshed every 30 seconds, and the two read actions. */
'use client';
import useSWR from 'swr';
import type { NotificationsView, ReadResult } from '#contracts/api/workspace/notifications.ts';
import { api } from '@/lib/api';

const notificationsKey = '/api/notifications';

export function useNotifications() {
  return useSWR(notificationsKey, loadFirstPage, { refreshInterval: 30_000 });
}

function loadFirstPage() {
  return api<NotificationsView>(notificationsKey);
}

export function markRead(id: string) {
  return post<ReadResult>(`/api/notifications/${id}/read`, {});
}

function post<T>(path: string, body: object) {
  return api<T>(path, { method: 'POST', body: JSON.stringify(body) });
}

export function markAllRead(upTo: string) {
  return post<ReadResult>('/api/notifications/read-all', { upTo });
}

export function loadOlder(before: string) {
  return api<NotificationsView>(`${notificationsKey}?before=${before}`);
}
