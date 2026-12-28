/** The supported run controls in the design's tiles and card-row layout. */
'use client';
import { useState } from 'react';
import type { RunSummary } from '#contracts/api/console.ts';
import { useSession } from '@/lib/session';
import { ReviewDialog } from './ReviewDialog';
import { RunRow } from './RunRow';
import { StopDialog } from './StopDialog';
import { useControls } from './useControls';
import { useRuns } from './useRuns';

const statuses = ['working', 'waiting', 'paused'];

export function RunsTab() {
  const { data, error, mutate } = useRuns();
  const { view } = useSession();
  const controls = useControls(() => mutate());
  const [reviewing, setReviewing] = useState<RunSummary | null>(null);
  const stopping = useStopping(controls.send);
  if (error || controls.error) return <p className="empty">{controls.error ?? error?.message}</p>;
  if (!data) return <p className="empty">Loading runs…</p>;
  const row = { allowed: view?.allowed ?? [], busy: controls.busy, onControl: controls.send };
  return (
    <>
      <RunTiles runs={data} />
      <ul className="list">
        {data.map((run) => (
          <RunRow key={run.id} run={run} {...row} onReview={setReviewing} onStop={stopping.ask} />
        ))}
      </ul>
      <StopDialog {...stopping.dialog} />
      <ReviewDialog
        onClose={() => setReviewing(null)}
        onDone={() => void mutate()}
        run={reviewing}
      />
    </>
  );
}

/** Which run is being asked about; the dialog closes on Cancel and on Stop. */
function useStopping(send: ReturnType<typeof useControls>['send']) {
  const [run, ask] = useState<RunSummary | null>(null);
  const onStop = (note: string) => {
    if (run) void send(run, 'stop', note);
    ask(null);
  };
  return { ask, dialog: { open: run !== null, onCancel: () => ask(null), onStop } };
}

function RunTiles({ runs }: { runs: RunSummary[] }) {
  return (
    <div className="tiles">
      {statuses.map((status) => (
        <div className="tile" key={status}>
          <b>{runs.filter((run) => run.status === status).length}</b>
          <span>{status}</span>
        </div>
      ))}
    </div>
  );
}
