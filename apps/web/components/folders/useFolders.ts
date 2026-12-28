/** The folder list, and which folders are open, remembered in this browser. */
'use client';
import { useState } from 'react';
import useSWR from 'swr';
import { folders, syncThreads } from '@/lib/threads';

type Open = Record<string, boolean>;

export function useFolders() {
  const [chosen, setChosen] = useState<Open>({});
  const { data, error, mutate } = useSWR('/api/folders', folders, { refreshInterval: 15000 });
  // Its own timer: syncing from the folder list's `onSuccess` reloads the list, which syncs again.
  useSWR('/api/threads/sync', syncThreads, {
    refreshInterval: 15000,
    onSuccess: ({ added }) => void (added && mutate()),
  });
  const isOpen = (id: string) => chosen[id] ?? getOpen()[id] ?? false;
  const set = (id: string, value: boolean) => {
    const next = { ...getOpen(), ...chosen, [id]: value };
    setChosen(next);
    remember(next);
  };
  const toggle = (id: string) => set(id, !isOpen(id));
  const open = (id: string) => set(id, true);
  return { data, error, mutate, isOpen, toggle, open };
}

function getOpen() {
  try {
    return JSON.parse(localStorage.os_folders ?? '{}') as Open;
  } catch {
    return {};
  }
}

function remember(open: Open) {
  try {
    localStorage.os_folders = JSON.stringify(open);
  } catch {
    return; /* Storage may be blocked; retain this-tab state. */
  }
}
