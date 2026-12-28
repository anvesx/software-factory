/** The sidebar: brand and bell, thread search, navigation, folders and account. */
'use client';
import { useState } from 'react';
import { Folders } from '@/components/folders/Folders';
import { Bell } from '@/components/notifications/Bell';
import { cx } from '@/components/ui/cx';
import { Icon } from '@/components/ui/Icon';
import { Account } from './Account';
import { SidebarNav } from './SidebarNav';

export function Sidebar({ open, close }: { open: boolean; close: () => void }) {
  const [query, setQuery] = useState('');
  return (
    <aside className={cx('side', open && 'open')}>
      <div className="brand">
        <span className="logo" aria-hidden="true" />
        <b>Company OS</b>
        <Bell />
      </div>
      <label className="search">
        <Icon name="search" size="sm" />
        <input
          type="search"
          placeholder="Search threads"
          aria-label="Search threads"
          maxLength={100}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      <SidebarNav close={close} />
      <Folders query={query} close={close} />
      <Account close={close} />
    </aside>
  );
}
