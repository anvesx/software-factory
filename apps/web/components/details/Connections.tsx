/** The connected systems, each linking to its settings page. */
'use client';
import Link from 'next/link';
import type { ConnectionsView } from '#contracts/api/connections.ts';
import { useConnections } from '@/components/connectors/client';
import { LoadError } from '@/components/trace/LoadError';
import { StatusDot } from '@/components/ui/StatusDot';

export function Connections() {
  const { data, error, mutate } = useConnections();
  return (
    <section>
      <h4>Connectors</h4>
      {error && <LoadError retry={() => void mutate()} text="Connectors could not load." />}
      {!data && !error && <p className="empty">Loading connectors…</p>}
      {data && <Rows view={data} />}
    </section>
  );
}

function Rows({ view }: { view: ConnectionsView }) {
  const repos = view.repos.map((link) => `${link.owner}/${link.repo}`).join(', ');
  const rows = [
    view.pulse && { id: 'pulse', name: 'Pulse', note: view.pulse.projectName },
    repos && { id: 'github', name: 'GitHub', note: repos },
  ].filter((row) => typeof row === 'object' && row !== null);
  if (rows.length === 0) return <p className="empty">Nothing connected.</p>;
  return (
    <ul>
      {rows.map((row) => (
        <li key={row.id}>
          <Link className="prow" href={`/settings/connectors/${row.id}`} title={row.note}>
            <StatusDot status="watch" />
            <span className="grow">{row.name}</span>
            <span className="time">On</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
