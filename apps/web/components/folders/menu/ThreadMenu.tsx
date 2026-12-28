/** The dots on a thread row: rename, move to a folder, archive. */
'use client';
import MenuList from '@mui/material/MenuList';
import Popover from '@mui/material/Popover';
import { useState } from 'react';
import type { ThreadSummary } from '#contracts/api/workspace/threads.ts';
import { Icon } from '@/components/ui/Icon';
import { RenameDialog } from './RenameDialog';
import { ThreadActions } from './ThreadActions';

const BARE = { background: 'none', boxShadow: 'none', overflow: 'visible' };

export function ThreadMenu({ thread }: { thread: ThreadSummary }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [renaming, setRenaming] = useState(false);
  const rename = () => {
    setAnchor(null);
    setRenaming(true);
  };
  return (
    <>
      <button
        aria-expanded={Boolean(anchor)}
        aria-haspopup="menu"
        aria-label={`Actions for ${thread.title}`}
        className="icon-btn sm"
        onClick={(event) => setAnchor(event.currentTarget)}
        type="button"
      >
        <Icon name="more" size="sm" />
      </button>
      <Menu anchor={anchor} close={() => setAnchor(null)} rename={rename} thread={thread} />
      {renaming && <RenameDialog close={() => setRenaming(false)} thread={thread} />}
    </>
  );
}

type MenuProps = {
  anchor: HTMLElement | null;
  close: () => void;
  rename: () => void;
  thread: ThreadSummary;
};

/** MUI places the list outside the scrolling sidebar, moves focus in it and closes it. */
function Menu({ anchor, close, rename, thread }: MenuProps) {
  return (
    <Popover
      anchorEl={anchor}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      onClose={close}
      open={Boolean(anchor)}
      slotProps={{ paper: { sx: BARE } }}
    >
      <MenuList autoFocusItem className="menu-list" component="div" sx={{ position: 'static' }}>
        <ThreadActions close={close} rename={rename} thread={thread} />
      </MenuList>
    </Popover>
  );
}
