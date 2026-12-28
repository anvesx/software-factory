/** The menu's items. Plain buttons take the design's menu look. */
'use client';
import useSWR from 'swr';
import type { ThreadSummary } from '#contracts/api/workspace/threads.ts';
import type { IconName } from '@/components/ui/Icon';
import { Icon } from '@/components/ui/Icon';
import { folders } from '@/lib/threads';
import { useChangeThread } from './useChangeThread';

type Props = { thread: ThreadSummary; close: () => void; rename: () => void };
type Item = { label: string; icon: IconName; pick: () => void };

export function ThreadActions({ thread, close, rename }: Props) {
  const items = useItems(thread, close, rename);
  return items.map(({ label, icon, pick }) => (
    <button key={label} onClick={pick} role="menuitem" tabIndex={-1} type="button">
      <Icon name={icon} size="sm" />
      <span>{label}</span>
    </button>
  ));
}

function useItems({ id, folderId, title }: ThreadSummary, close: () => void, rename: () => void) {
  const { data } = useSWR('/api/folders', folders);
  const { attempt } = useChangeThread();
  const others = data?.folders.filter((folder) => folder.id !== folderId) ?? [];
  const moves: Item[] = others.map((folder) => ({
    label: `Move to ${folder.name}`,
    icon: 'folder',
    pick: () => {
      close();
      void attempt(id, { folderId: folder.id }, null);
    },
  }));
  const archive = () => {
    close();
    void attempt(id, { archived: true }, { text: `Archived “${title}”`, undo: { id } });
  };
  const edit: Item = { label: 'Rename', icon: 'edit', pick: rename };
  return [edit, ...moves, { label: 'Archive', icon: 'eyeOff', pick: archive } satisfies Item];
}
