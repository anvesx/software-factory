/** The signed-in person at the foot of the sidebar, and the way into Settings. */
'use client';
import { useRouter } from 'next/navigation';
import { Avatar } from '@/components/ui/Avatar';
import { Icon } from '@/components/ui/Icon';
import { useSession } from '@/lib/session';

export function Account({ close }: { close: () => void }) {
  const router = useRouter();
  const me = useSession().view?.me;
  const go = (path: string) => {
    close();
    router.push(path);
  };
  return (
    <div className="foot">
      <button type="button" className="me-row" onClick={() => go('/settings/profile')}>
        <Avatar name={me?.name ?? ''} />
        <span className="grow">
          <b>{me?.name}</b>
          <small>{me?.role}</small>
        </span>
      </button>
      <button
        type="button"
        className="icon-btn"
        aria-label="Settings"
        onClick={() => go('/settings/appearance')}
      >
        <Icon name="settings" />
      </button>
    </div>
  );
}
