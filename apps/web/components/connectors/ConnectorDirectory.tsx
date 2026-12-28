/** The connector directory: one section with two linked entries. */
'use client';
import Link from 'next/link';
import type { ConnectionsView } from '#contracts/api/connections.ts';
import { ApiError } from '@/lib/api';
import type { Connector } from './catalog';
import { connectors } from './catalog';
import { useConnections } from './client';
import { Notice } from './Notice';
import { StatusChip } from './StatusChip';
import { Tile } from './Tile';

export function ConnectorDirectory() {
  const { data, error, mutate } = useConnections();
  const viewer = error instanceof ApiError && error.status === 403;
  return (
    <>
      <h1>Connectors</h1>
      {viewer && <Notice severity="info">Your role cannot connect services.</Notice>}
      {error && !viewer && (
        <Notice severity="error" retry={() => void mutate()}>
          {error.message}
        </Notice>
      )}
      <section className="dir">
        <header>
          <h2>From your organization</h2>
        </header>
        <ul>
          {connectors.map((item) => (
            <li key={item.id}>
              <Entry item={item} view={data} />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function Entry({ item, view }: { item: Connector; view: ConnectionsView | undefined }) {
  return (
    <Link className="entry" href={`/settings/connectors/${item.id}`}>
      <Tile item={item} />
      <span className="grow">
        <span className="name">
          <b>{item.name}</b>
          <StatusChip id={item.id} view={view} />
        </span>
        <span className="about">{item.about}</span>
        <span className="meta">Connector · By {item.by}</span>
      </span>
    </Link>
  );
}
