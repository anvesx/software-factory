/** Connections data shared by the directory and both detail pages. */
'use client';
import useSWR from 'swr';
import type { ConnectionsView } from '#contracts/api/connections.ts';
import { api } from '@/lib/api';
import type { ConnectorId } from './catalog';

export const connectionsKey = '/api/connections';

/** On a detail page the view refreshes every 15 s, except while a connect form is open. */
export function useConnections(detail?: ConnectorId) {
  const poll = (view?: ConnectionsView) =>
    detail && view && isConnected(detail, view) ? 15_000 : 0;
  return useSWR(connectionsKey, load, { refreshInterval: poll, revalidateOnFocus: true });
}

function load() {
  return api<ConnectionsView>(connectionsKey);
}

export function isConnected(id: ConnectorId, view: ConnectionsView) {
  return id === 'pulse' ? view.pulse !== null : view.repos.length > 0;
}

export function post<T = { ok: true }>(path: string, body: object = {}) {
  return api<T>(`/api/connections${path}`, { method: 'POST', body: JSON.stringify(body) });
}

export function get<T>(path: string) {
  return api<T>(`/api/connections${path}`);
}

export function messageOf(error: unknown) {
  return error instanceof Error ? error.message : 'The request failed.';
}
