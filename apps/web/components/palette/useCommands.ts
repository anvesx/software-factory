/** Places, threads and folders that match the query, and what choosing one does. */
'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import useSWR from 'swr';
import { useNav } from '@/components/shell/useNav';
import { createThread, folders, searchThreads } from '@/lib/threads';

export type Command = { id: string; label: string; go: () => Promise<string> };

export function useCommands(query: string, done: () => void) {
  const router = useRouter();
  const [failure, setFailure] = useState('');
  const { commands, loading, failed } = useMatches(query);
  const run = async (command: Command) => {
    try {
      router.push(await command.go());
      done();
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'That did not work.');
    }
  };
  const empty = commands.length === 0 ? 'No match.' : '';
  const status = failure || (failed && 'Search failed.') || (loading ? 'Searching…' : empty);
  return { commands, status, run };
}

function useMatches(query: string) {
  const nav = useNav();
  const found = useSWR(['/api/threads', query], () => searchThreads(query), {
    keepPreviousData: true,
  });
  const list = useSWR('/api/folders', folders);
  const needle = query.trim().toLowerCase();
  const matches = (command: Command) => command.label.toLowerCase().includes(needle);
  const places = [...nav, { path: '/settings/appearance', label: 'Settings' }].map((place) =>
    open(place.path, `Go to ${place.label}`),
  );
  const threads = (found.data?.threads ?? []).map((t) => open(`/t/${t.id}`, `Open ${t.title}`));
  const starts = (list.data?.folders ?? []).map((f) => start(f.id, f.name));
  const commands = [...places.filter(matches), ...threads, ...starts.filter(matches)];
  return { commands: commands.slice(0, 8), loading: found.isLoading, failed: found.error };
}

function open(path: string, label: string): Command {
  return { id: path, label, go: async () => path };
}

function start(folderId: string, name: string): Command {
  const go = async () => `/t/${(await createThread({ folderId })).thread.id}`;
  return { id: `new-${folderId}`, label: `New thread in ${name}`, go };
}
