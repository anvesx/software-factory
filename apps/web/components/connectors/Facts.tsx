/** Side panel on a connector page: what it reads and what it writes. */
import type { Connector } from './catalog';

export function Facts({ item }: { item: Connector }) {
  return (
    <aside className="detail-side">
      <h4>Reads</h4>
      <p>{item.reads.join(', ')}</p>
      <h4>Writes</h4>
      <p>{item.writes.join(', ')}</p>
    </aside>
  );
}
