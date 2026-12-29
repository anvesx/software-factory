/** Thread rows, each with its status marks; the open thread is highlighted. */
'use client';
import { usePathname, useRouter } from 'next/navigation';
import type { ThreadSummary } from '#contracts/api/workspace/threads.ts';
import { cx } from '@/components/ui/cx';
import { useCanStart } from '@/lib/session';
import { ThreadMenu } from './menu/ThreadMenu';
import { ThreadMarks } from './ThreadMarks';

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
      <div className={cx('row', on && 'on')} key={thread.id}>
        <button
          type="button"
          className="thread"
          aria-current={on ? 'page' : undefined}
          onClick={() => go(thread.id)}
        >
          <span className="title">{thread.title}</span>
          <ThreadMarks thread={thread} />
        </button>
        {canStart && <ThreadMenu thread={thread} />}
      </div>
    );
  });
}
