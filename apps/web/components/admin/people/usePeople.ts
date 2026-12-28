/** People data: the list, one person's history, and the two writes. */
'use client';
import useSWR from 'swr';
import type { Role } from '#contracts/api/console.ts';
import type { ChangeBody, HistoryView, PeopleView } from '#contracts/api/people.ts';
import { get, post } from '../client';

const peopleKey = '/api/people';
export type Row = PeopleView['people'][number];

export function usePeople() {
  return useSWR(peopleKey, () => get<PeopleView>(peopleKey));
}

export function useHistory(id: string | null) {
  const key = id ? `${peopleKey}/${id}/history` : null;
  return useSWR(key, (path: string) => get<HistoryView>(path), { revalidateOnFocus: false });
}

export function invite(email: string, role: Role) {
  return post(peopleKey, { email, role });
}

export function change(id: string, body: ChangeBody) {
  return post(`${peopleKey}/${id}`, body);
}
