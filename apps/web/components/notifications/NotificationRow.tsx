/** One notification: dimmed once read, announced as unread until then, text only. */
import type { NotificationView } from '#contracts/api/workspace/notifications.ts';
import { cx } from '@/components/ui/cx';
import { ageOf, titleOf } from './text';

type Props = { item: NotificationView; now: number; onPick: (item: NotificationView) => void };

export function NotificationRow({ item, now, onPick }: Props) {
  return (
    <li>
      <button type="button" className={cx(item.read && 'read')} onClick={() => onPick(item)}>
        <b>
          {!item.read && <span className="sr-only">Unread: </span>}
          {titleOf(item.kind, item.ticketId)}
        </b>
        <small>{ageOf(item.at, now)}</small>
      </button>
    </li>
  );
}
