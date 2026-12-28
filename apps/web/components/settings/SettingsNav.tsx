/** Settings menu: three pages and Log out. */
'use client';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { cx } from '@/components/ui/cx';
import type { IconName } from '@/components/ui/Icon';
import { Icon } from '@/components/ui/Icon';
import { signOut } from '@/lib/session';

const PAGES: readonly (readonly [string, string, IconName])[] = [
  ['appearance', 'Appearance', 'palette'],
  ['profile', 'Profile', 'user'],
  ['connectors', 'Connectors', 'plug'],
];

export function SettingsNav() {
  const pathname = usePathname();
  const router = useRouter();
  return (
    <nav className="set-menu" aria-label="Settings">
      <h2>Settings</h2>
      {PAGES.map(([id, label, icon]) => {
        const on = pathname.startsWith(`/settings/${id}`);
        return (
          <button
            key={id}
            type="button"
            className={cx(on && 'on')}
            aria-current={on ? 'page' : undefined}
            onClick={() => router.push(`/settings/${id}`)}
          >
            <Icon name={icon} size="sm" />
            <span>{label}</span>
          </button>
        );
      })}
      <LogOut />
    </nav>
  );
}

function LogOut() {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const leave = async () => {
    setBusy(true);
    setFailed(false);
    try {
      await signOut();
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };
  return (
    <>
      <button type="button" className="logout" disabled={busy} onClick={() => void leave()}>
        <Icon name="logout" size="sm" />
        <span>Log out</span>
      </button>
      {failed && (
        <p className="err" role="alert">
          Sign out failed. You are still signed in.
        </p>
      )}
    </>
  );
}
