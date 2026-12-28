/** A folder's name, its thread count, and the button that starts a thread in it. */
'use client';
import { Icon } from '@/components/ui/Icon';
import { useCanStart } from '@/lib/session';
import type { FolderRowProps } from './FolderRow';

export function FolderHead(props: FolderRowProps & { add: () => Promise<void>; busy: boolean }) {
  const { folder, open, onToggle } = props;
  const canStart = useCanStart();
  return (
    <div className="folder-head">
      <button
        type="button"
        className="folder-name"
        aria-expanded={open}
        onClick={() => onToggle(folder.id)}
      >
        <Icon name={open ? 'down' : 'right'} size="sm" />
        <Icon name="folder" size="sm" />
        <span>{folder.name}</span>
        <em>{folder.threadCount}</em>
      </button>
      {canStart && (
        <button
          type="button"
          className="icon-btn sm"
          aria-label={`New thread in ${folder.name}`}
          disabled={props.busy}
          onClick={() => void props.add()}
        >
          <Icon name="plus" size="sm" />
        </button>
      )}
    </div>
  );
}
