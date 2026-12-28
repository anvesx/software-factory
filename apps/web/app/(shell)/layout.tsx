/** Protected application shell: sidebar, page and command palette. */
import type { ReactNode } from 'react';
import { SessionBoundary } from '@/components/shell/SessionBoundary';
import { ShellFrame } from '@/components/shell/ShellFrame';

export default function ShellLayout({ children }: { children: ReactNode }) {
  return (
    <SessionBoundary>
      <ShellFrame>{children}</ShellFrame>
    </SessionBoundary>
  );
}
