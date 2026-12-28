/** A connector page: header, status, side facts, and the body for Pulse or GitHub. */
'use client';
import Link from 'next/link';
import type { ConnectionsView } from '#contracts/api/connections.ts';
import { Icon } from '@/components/ui/Icon';
import { ApiError } from '@/lib/api';
import { useSession } from '@/lib/session';
import type { Connector } from './catalog';
import { useConnections } from './client';
import { Facts } from './Facts';
import { GitHubPanel } from './github/GitHubPanel';
import { Notice } from './Notice';
import { PulsePanel } from './pulse/PulsePanel';
import { StatusChip } from './StatusChip';
import { Tile } from './Tile';

export function ConnectorDetail({ item }: { item: Connector }) {
  const { data, error, mutate } = useConnections(item.id);
  return (
    <div className="detail">
      <Link className="linkish back" href="/settings/connectors">
        <Icon name="left" size="sm" />
        <span>Connectors</span>
      </Link>
      <header className="detail-head">
        <Tile item={item} />
        <div className="grow">
          <h1>
            {item.name} <StatusChip id={item.id} view={data} />
          </h1>
          <p>Connector · By {item.by}</p>
        </div>
      </header>
      <div className="detail-body">
        <div>
          <p>{item.about}</p>
          <Body data={data} error={error} item={item} retry={() => void mutate()} />
        </div>
        <Facts item={item} />
      </div>
    </div>
  );
}

type BodyProps = {
  item: Connector;
  data: ConnectionsView | undefined;
  error: Error | undefined;
  retry: () => void;
};

function Body({ item, data, error, retry }: BodyProps) {
  const { view } = useSession();
  if (error instanceof ApiError && error.status === 403)
    return <Notice severity="info">Your role cannot connect services.</Notice>;
  if (error)
    return (
      <Notice severity="error" retry={retry}>
        {error.message}
      </Notice>
    );
  if (!data)
    return (
      <p className="hint" role="status">
        Loading…
      </p>
    );
  if (item.id === 'pulse') return <PulsePanel view={data} />;
  return <GitHubPanel admin={Boolean(view?.allowed.includes('manage-users'))} view={data} />;
}
