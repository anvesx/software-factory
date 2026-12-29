/** The right end of a thread row: its pull requests, then whether it runs or needs you. */
import type { ThreadSummary } from '#contracts/api/workspace/threads.ts';
import { Icon } from '@/components/ui/Icon';

/** Only these draw a dot; every other state is there for screen readers. */
const DOTS: Partial<Record<string, string>> = {
  working: 'In progress',
  waiting: 'Needs you',
  failed: 'Failed',
};

export function ThreadMarks({ thread }: { thread: ThreadSummary }) {
  const word = thread.status ?? 'chat';
  const dot = DOTS[word];
  return (
    <>
      {thread.pullRequests > 0 && <Pulls count={thread.pullRequests} />}
      {dot ? (
        <i className={`dot s-${word}`} title={dot}>
          <span className="sr-only">{dot}</span>
        </i>
      ) : (
        <span className="sr-only">{word}</span>
      )}
    </>
  );
}

function Pulls({ count }: { count: number }) {
  const label = count === 1 ? '1 pull request' : `${count} pull requests`;
  return (
    <span className="pulls" title={label}>
      <Icon name="pull" size="sm" />
      <span aria-hidden="true">{count}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
