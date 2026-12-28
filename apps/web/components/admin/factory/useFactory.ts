/** The factory switch state, polled every 10 s, and the write. */
'use client';
import useSWR from 'swr';
import type { FactoryBody, FactoryView } from '#contracts/api/factory.ts';
import { get, post } from '../client';

const factoryKey = '/api/factory';

export function useFactory() {
  return useSWR(factoryKey, () => get<FactoryView>(factoryKey), { refreshInterval: 10_000 });
}

export function setFactory(body: FactoryBody) {
  return post<FactoryView>(factoryKey, body);
}
