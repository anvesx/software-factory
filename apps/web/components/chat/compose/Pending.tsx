/** Plan comments waiting to be sent, stacked above the composer. */
'use client';
import type { Draft } from '@/components/plan/usePlan';
import { Icon } from '@/components/ui/Icon';

type Props = { list: Draft[]; remove: (id: string) => void; blocked?: string };

export function Pending({ list, remove, blocked }: Props) {
  if (!list.length) return null;
  const count = `${list.length} plan comment${list.length > 1 ? 's' : ''}, sent together`;
  return (
    <section aria-label="Plan comments to send" className="pending">
      <header>{blocked ? `${count}. ${blocked}` : count}</header>
      <ul className="scroll">
        {list.map((draft) => (
          <li key={draft.id}>
            <span className="grow">
              <q>{draft.quote}</q>
              <span>{draft.text}</span>
            </span>
            <button
              aria-label="Remove comment"
              className="icon-btn sm"
              onClick={() => remove(draft.id)}
              title="Remove"
              type="button"
            >
              <Icon name="x" size="sm" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
