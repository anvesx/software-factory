/** Thread rows, each with a status dot; the open thread is highlighted. */
'use client';
import { usePathname, useRouter } from 'next/navigation';
import type { ThreadSummary } from '#contracts/api/workspace/threads.ts';
import { cx } from '@/components/ui/cx';
import { useCanStart } from '@/lib/session';
import { ThreadMenu } from './menu/ThreadMenu';

export function ThreadRows({ threads, close }: { threads: ThreadSummary[]; close: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const canStart = useCanStart();
  const go = (id: string) => {
    close();
    router.push(`/t/${id}`);
  };
  return threads.map((thread) => {
    const on = pathname === `/t/${thread.id}`;
    return (
      <div className="folder-head" key={thread.id}>
        <button
          type="button"
          className={cx('thread', on && 'on')}
          style={{ minWidth: 0 }}
          aria-current={on ? 'page' : undefined}
          onClick={() => go(thread.id)}
        >
          <Dot status={thread.status} />
          <span>{thread.title}</span>
        </button>
        {canStart && <ThreadMenu thread={thread} />}
      </div>
    );
  });
}

/** The design has no `done` or `failed` colour: they take watch's and stopped's. */
const looks: Partial<Record<string, string>> = { done: 'watch', failed: 'stopped' };

function Dot({ status }: { status: ThreadSummary['status'] }) {
  const word = status ?? 'chat';
  return (
    <i className={`dot s-${looks[word] ?? word}`} title={word}>
      <span className="sr-only">{word}</span>
    </i>
  );
}
