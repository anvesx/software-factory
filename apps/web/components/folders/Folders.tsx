/** Private folders and their threads; while searching, only the folders with a match. */
'use client';
import { FolderRow } from './FolderRow';
import { ThreadNotice } from './menu/ThreadNotice';
import { useFolders } from './useFolders';
import { useSearch } from './useSearch';

export function Folders({ query, close }: { query: string; close: () => void }) {
  const folders = useFolders();
  const search = useSearch(query);
  const all = folders.data?.folders ?? [];
  const found = search.threads;
  const shown = query ? all.filter((f) => found?.some((t) => t.folderId === f.id)) : all;
  return (
    <div className="folders scroll">
      <h4>
        <span>Folders</span>
      </h4>
      <ListState folders={folders} />
      {query && <SearchState query={query} search={search} />}
      {shown.map((folder) => (
        <FolderRow
          key={folder.id}
          folder={folder}
          found={query ? found?.filter((t) => t.folderId === folder.id) : undefined}
          open={Boolean(query) || folders.isOpen(folder.id)}
          onToggle={folders.toggle}
          onOpen={folders.open}
          refresh={folders.mutate}
          close={close}
        />
      ))}
      <ThreadNotice />
    </div>
  );
}

function ListState({ folders }: { folders: ReturnType<typeof useFolders> }) {
  const { data, error, mutate } = folders;
  if (error)
    return (
      <p className="empty" role="alert">
        <button type="button" className="linkish" onClick={() => void mutate()}>
          Retry folders
        </button>
      </p>
    );
  if (!data) return <p className="empty">Loading folders…</p>;
  if (data.folders.length === 0) return <p className="empty">No folders yet</p>;
  return null;
}

function SearchState({ query, search }: { query: string; search: ReturnType<typeof useSearch> }) {
  if (search.error)
    return (
      <p className="empty" role="alert">
        Search failed.
      </p>
    );
  if (!search.threads) return <p className="empty">Searching…</p>;
  if (search.threads.length) return null;
  return <p className="empty">No thread matches “{query}”.</p>;
}
