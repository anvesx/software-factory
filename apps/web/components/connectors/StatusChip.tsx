/** "Connected" only once the server says so; nothing while loading or failed. */
import type { ConnectionsView } from '#contracts/api/connections.ts';
import type { ConnectorId } from './catalog';
import { isConnected } from './client';

export function StatusChip({ id, view }: { id: ConnectorId; view: ConnectionsView | undefined }) {
  if (!view || !isConnected(id, view)) return null;
  return <em className="chip on">Connected</em>;
}
