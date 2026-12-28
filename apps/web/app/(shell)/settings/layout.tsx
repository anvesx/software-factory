/** Settings keeps the navigation next to each settings screen. */
import type { ReactNode } from 'react';
import { SettingsNav } from '@/components/settings/SettingsNav';

export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="settings">
      <SettingsNav />
      <div className="page scroll">
        <div className="wrap">{children}</div>
      </div>
    </div>
  );
}
