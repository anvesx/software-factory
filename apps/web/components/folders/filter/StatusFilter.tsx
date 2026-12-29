/** The folder's filter button: tick the thread states to show. */
'use client';
import MenuList from '@mui/material/MenuList';
import Popover from '@mui/material/Popover';
import { useState } from 'react';
import type { ThreadState } from '#contracts/api/workspace/threads.ts';
import { THREAD_STATES } from '#contracts/api/workspace/threads.ts';
import { Icon } from '@/components/ui/Icon';

const BARE = { background: 'none', boxShadow: 'none', overflow: 'visible' };
const LABELS: Record<ThreadState, string> = {
  waiting: 'Needs you',
  working: 'In progress',
  paused: 'Paused',
  failed: 'Failed',
  stopped: 'Stopped',
  done: 'Completed',
  chat: 'Not started',
};

export type Filter = {
  /** What the server says it is showing; absent until the folder has loaded. */
  showing?: ThreadState[];
  changed: boolean;
  choose: (value: string) => void;
};

export function StatusFilter({ name, filter, onOpen }: Props) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <>
      <button
        type="button"
        className={filter.changed ? 'icon-btn sm on' : 'icon-btn sm'}
        aria-label={`Filter threads in ${name}`}
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        onClick={(event) => {
          onOpen();
          setAnchor(event.currentTarget);
        }}
      >
        <Icon name="filter" size="sm" />
      </button>
      <Popover
        anchorEl={anchor}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        onClose={() => setAnchor(null)}
        open={Boolean(anchor)}
        slotProps={{ paper: { sx: BARE } }}
      >
        <MenuList autoFocusItem className="menu-list" component="div" sx={{ position: 'static' }}>
          <States filter={filter} />
        </MenuList>
      </Popover>
    </>
  );
}

type Props = { name: string; filter: Filter; onOpen: () => void };

function States({ filter }: { filter: Filter }) {
  const on = filter.showing ?? [];
  const flip = (state: ThreadState) =>
    filter.choose(String(on.includes(state) ? on.filter((s) => s !== state) : [...on, state]));
  return THREAD_STATES.map((state) => (
    <button
      key={state}
      type="button"
      role="menuitemcheckbox"
      aria-checked={on.includes(state)}
      tabIndex={-1}
      disabled={!filter.showing}
      onClick={() => flip(state)}
    >
      <span className="tick">{on.includes(state) && <Icon name="check" size="sm" />}</span>
      <span>{LABELS[state]}</span>
    </button>
  ));
}
