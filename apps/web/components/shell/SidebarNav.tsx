/** Chat, Tasks and Admin, with the number of runs waiting on a person beside Tasks. */
'use client';
import { useRouter } from 'next/navigation';
import useSWR from 'swr';
import type { RunSummary } from '#contracts/api/console.ts';
import { cx } from '@/components/ui/cx';
import { Icon } from '@/components/ui/Icon';
import { api } from '@/lib/api';
import { useNav } from './useNav';

export function SidebarNav({ close }: { close: () => void }) {
  const router = useRouter();
  const waiting = useWaiting();
  const go = (path: string) => {
    close();
    router.push(path);
  };
  return (
    <nav className="nav">
      {useNav().map((place) => (
        <button
          type="button"
          key={place.path}
          className={cx(place.on && 'on')}
          aria-current={place.on ? 'page' : undefined}
          onClick={() => go(place.path)}
        >
          <Icon name={place.icon} size="sm" />
          <span>{place.label}</span>
          {place.path === '/tasks' && waiting > 0 && (
            <em className="count" title={`${waiting} waiting`}>
              {waiting}
            </em>
          )}
        </button>
      ))}
    </nav>
  );
}

function useWaiting(): number {
  const load = () => api<RunSummary[]>('/api/runs');
  const { data } = useSWR('/api/runs', load, { refreshInterval: 15000 });
  return data?.filter((run) => run.status === 'waiting').length ?? 0;
}
