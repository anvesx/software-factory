/** The notification popover: open one, mark all read, load older ones. */
'use client';
import { ListStatus } from './ListStatus';
import { NotificationRow } from './NotificationRow';
import { useOlder } from './useOlder';
import { useOpenNotification } from './useOpenNotification';

export function NotificationList({ onClose }: { onClose: () => void }) {
  const list = useOlder();
  const pick = useOpenNotification(list.attempt, onClose);
  return (
    <div className="popover" role="dialog" aria-label="Notifications">
      <ListStatus list={list} />
      <ul className="scroll">
        {list.items.map((item) => (
          <NotificationRow item={item} key={item.id} now={Date.now()} onPick={pick} />
        ))}
      </ul>
      {list.next && (
        <p className="hint">
          <button type="button" className="linkish" onClick={() => void list.showOlder()}>
            Older
          </button>
        </p>
      )}
    </div>
  );
}
