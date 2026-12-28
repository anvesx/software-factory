/** Pulse body: the connect form, or the connected view. */
'use client';
import { useSWRConfig } from 'swr';
import type { ConnectionsView } from '#contracts/api/connections.ts';
import { connectionsKey } from '../client';
import { PulseConnect } from './PulseConnect';
import { PulseConnected } from './PulseConnected';

export function PulsePanel({ view }: { view: ConnectionsView }) {
  const { mutate } = useSWRConfig();
  if (view.pulse) return <PulseConnected view={{ ...view, pulse: view.pulse }} />;
  return <PulseConnect saved={() => void mutate(connectionsKey)} urls={view.pulseUrls} />;
}
