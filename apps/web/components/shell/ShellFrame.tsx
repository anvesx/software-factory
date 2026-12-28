/** The shell grid: menu button, sidebar drawer, page, and the Cmd/Ctrl-K palette. */
'use client';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { Palette } from '@/components/palette/Palette';
import { Icon } from '@/components/ui/Icon';
import { FactoryBanner } from './FactoryBanner';
import { Sidebar } from './Sidebar';
import { SidebarResizer } from './SidebarResizer';

export function ShellFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  // The drawer is open only on the page it was opened on, so navigating closes it.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const drawer = openAt === pathname;
  const close = () => setOpenAt(null);
  const [palette, setPalette] = useShortcuts(close);
  return (
    <div className="shell">
      <button
        type="button"
        className="icon-btn menu"
        aria-label="Menu"
        aria-expanded={drawer}
        onClick={() => setOpenAt(drawer ? null : pathname)}
      >
        <Icon name="menu" />
      </button>
      <Sidebar open={drawer} close={close} />
      <SidebarResizer />
      {drawer && <div className="scrim" aria-hidden="true" onClick={close} />}
      <main className="content">
        <FactoryBanner />
        {children}
      </main>
      {palette && <Palette onClose={() => setPalette(false)} />}
    </div>
  );
}

function useShortcuts(closeDrawer: () => void) {
  const [palette, setPalette] = useState(false);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPalette((shown) => !shown);
      } else if (event.key === 'Escape') {
        setPalette(false);
        closeDrawer();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [closeDrawer]);
  return [palette, setPalette] as const;
}
