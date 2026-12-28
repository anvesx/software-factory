/** The run details that open to the right of a thread. */
'use client';
import { Icon } from '@/components/ui/Icon';
import { Connections } from './Connections';
import { RunSections } from './RunSections';

export function DetailsPane({ runId, close }: { runId: string | null; close: () => void }) {
  return (
    <aside aria-label="Details" className="rpane details scroll">
      <header className="pane-head">
        <b>Details</b>
        <button aria-label="Close details" className="icon-btn sm" onClick={close} type="button">
          <Icon name="x" size="sm" />
        </button>
      </header>
      {runId ? (
        <RunSections key={runId} runId={runId} />
      ) : (
        <section>
          <p className="empty">No run in this thread yet.</p>
        </section>
      )}
      <Connections />
    </aside>
  );
}
