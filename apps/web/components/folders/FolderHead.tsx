/** A folder's name, its status filter, and the button that starts a thread in it. */
'use client';
import { Icon } from '@/components/ui/Icon';
import { useCanStart } from '@/lib/session';
import type { FolderRowProps } from './FolderRow';
import type { Filter } from './filter/StatusFilter';
import { StatusFilter } from './filter/StatusFilter';

type Props = FolderRowProps & { add: () => Promise<void>; busy: boolean; filter: Filter };

export function FolderHead(props: Props) {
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
        <span>{folder.name}</span>
        <Icon name={open ? 'down' : 'right'} size="sm" />
      </button>
      {!props.found && (
        <StatusFilter
          name={folder.name}
          filter={props.filter}
          onOpen={() => props.onOpen(folder.id)}
        />
      )}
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
