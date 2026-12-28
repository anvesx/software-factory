/** Connected Pulse: facts, assigned cards, Test, Change and Disconnect. */
'use client';
import { useState } from 'react';
import { useSWRConfig } from 'swr';
import type { ConnectionsView } from '#contracts/api/connections.ts';
import { connectionsKey } from '../client';
import { PulseConnect } from './PulseConnect';
import { PulseFacts } from './PulseFacts';
import { usePulseActions } from './usePulseActions';

type Props = { view: ConnectionsView & { pulse: NonNullable<ConnectionsView['pulse']> } };

export function PulseConnected({ view }: Props) {
  const { mutate } = useSWRConfig();
  const [changing, setChanging] = useState(false);
  const refresh = () => mutate(connectionsKey);
  const actions = usePulseActions(refresh);
  if (changing)
    return (
      <PulseConnect
        cancel={() => setChanging(false)}
        saved={() => {
          setChanging(false);
          void refresh();
        }}
        urls={view.pulseUrls}
      />
    );
  return <PulseFacts actions={actions} change={() => setChanging(true)} view={view} />;
}
