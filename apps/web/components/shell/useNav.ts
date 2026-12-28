/** The places this person can go: Chat, Tasks, and Admin when a tab is permitted. */
'use client';
import { usePathname } from 'next/navigation';
import { permittedTabs } from '@/components/admin/tabs';
import type { IconName } from '@/components/ui/Icon';
import { useSession } from '@/lib/session';

type Place = { path: string; label: string; icon: IconName; on: boolean };

export function useNav(): Place[] {
  const pathname = usePathname();
  const allowed = useSession().view?.allowed ?? [];
  const chat = pathname === '/' || pathname.startsWith('/t/');
  const places: Place[] = [
    { path: '/', label: 'Chat', icon: 'chat', on: chat },
    { path: '/tasks', label: 'Tasks', icon: 'tasks', on: pathname.startsWith('/tasks') },
  ];
  if (permittedTabs(allowed).length === 0) return places;
  const admin = pathname.startsWith('/admin');
  return [...places, { path: '/admin', label: 'Admin', icon: 'shield', on: admin }];
}
