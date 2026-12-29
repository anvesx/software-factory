/** One folder: open or close it, or start a thread in it. */
'use client';
import type { FoldersView, ThreadSummary } from '#contracts/api/workspace/threads.ts';
import { FolderHead } from './FolderHead';
import { useStatusFilter } from './filter/useStatusFilter';
import { ThreadRows } from './ThreadRows';
import { useFolderThreads } from './useFolderThreads';
import { useNewThread } from './useNewThread';

export type FolderRowProps = {
  folder: FoldersView['folders'][number];
  /** Search results for this folder; absent when not searching. */
  found?: ThreadSummary[];
  open: boolean;
  onToggle: (id: string) => void;
  onOpen: (id: string) => void;
  refresh: () => Promise<unknown>;
  close: () => void;
};

export function FolderRow(props: FolderRowProps) {
  const { folder, open, found, close } = props;
  const { chosen, choose } = useStatusFilter(folder.id);
  const list = useFolderThreads(folder.id, open && !found, chosen);
  const filter = { showing: list.showing, changed: chosen !== undefined, choose };
  const threads = useNewThread(folder.id, async () => {
    props.onOpen(folder.id);
    close();
    await Promise.all([list.mutate(), props.refresh()]);
  });
  return (
    <div className="folder">
      <FolderHead {...props} add={threads.add} busy={threads.busy} filter={filter} />
      {threads.failure && <Failure text={threads.failure} />}
      {list.error && !found && <Failure text="Unable to load these threads." />}
      {open && <ThreadRows close={close} threads={found ?? list.threads} />}
      {open && !found && list.empty && <p className="empty">No threads match the filter.</p>}
      {open && !found && list.more && <ShowMore onClick={list.more} />}
    </div>
  );
}

function ShowMore({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="btn ghost sm" onClick={onClick}>
      Show more
    </button>
  );
}

function Failure({ text }: { text: string }) {
  return (
    <p className="empty" role="alert">
      {text}
    </p>
  );
}
