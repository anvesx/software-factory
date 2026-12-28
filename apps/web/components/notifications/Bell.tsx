/** The bell beside the logo: unread badge up to 999+, and the list in a popover. */
'use client';
import { useRef, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { useDismiss } from '@/components/ui/useDismiss';
import { NotificationList } from './NotificationList';
import { bellName } from './text';
import { useNotifications } from './useNotifications';

export function Bell() {
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const unread = useNotifications().data?.unread ?? 0;
  useDismiss(box, open, () => setOpen(false));
  return (
    <div className="bell" ref={box}>
      <button
        type="button"
        className="icon-btn"
        aria-label={bellName(unread)}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Icon name="bell" />
        {unread > 0 && <span className="badge">{unread > 999 ? '999+' : unread}</span>}
      </button>
      {open && <NotificationList onClose={() => setOpen(false)} />}
    </div>
  );
}
