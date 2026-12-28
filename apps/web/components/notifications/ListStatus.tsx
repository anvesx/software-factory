/** Heading with Mark all read, and the failure, loading and empty states. */
'use client';
import { markAllRead } from './useNotifications';
import type { useOlder } from './useOlder';

type List = ReturnType<typeof useOlder>;

export function ListStatus({ list }: { list: List }) {
  const { data, failure, items, attempt } = list;
  const newest = items[0];
  return (
    <>
      <header>
        <b>Notifications</b>
        <button
          type="button"
          className="linkish"
          disabled={!data?.unread || !newest}
          onClick={() => newest && void attempt(() => markAllRead(newest.id))}
        >
          Mark all read
        </button>
      </header>
      {failure && (
        <p className="hint" role="alert">
          {failure}
        </p>
      )}
      <LoadState list={list} />
    </>
  );
}

function LoadState({ list }: { list: List }) {
  const { data, error, isLoading, items, mutate } = list;
  if (isLoading) return <p className="hint">Loading…</p>;
  if (error && !data)
    return (
      <p className="hint" role="alert">
        Unable to load notifications.{' '}
        <button type="button" className="linkish" onClick={() => void mutate()}>
          Retry
        </button>
      </p>
    );
  if (data && !items.length) return <p className="hint">No notifications</p>;
  return null;
}
