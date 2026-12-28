/** The Tasks view splits real runs by whether a person must act. */
'use client';
import { useRuns } from '@/components/admin/runs/useRuns';
import { RunRow } from './RunRow';

export function Tasks() {
  const { data, error } = useRuns();
  const needs = data?.filter((run) => run.status === 'waiting') ?? [];
  const rest = data?.filter((run) => run.status !== 'waiting') ?? [];
  return (
    <div className="page scroll">
      <div className="wrap">
        <h1>Tasks</h1>
        {error && <p className="empty">{error.message}</p>}
        {!error && !data && <p className="empty">Loading tasks…</p>}
        {data && <TaskGroups needs={needs} rest={rest} />}
      </div>
    </div>
  );
}

function TaskGroups({
  needs,
  rest,
}: {
  needs: ReturnType<typeof useRuns>['data'];
  rest: ReturnType<typeof useRuns>['data'];
}) {
  const waiting = needs ?? [];
  const allRuns = rest ?? [];
  return (
    <>
      <h2>
        Needs you <em>{waiting.length}</em>
      </h2>
      {waiting.length ? (
        <RunList runs={waiting} />
      ) : (
        <p className="empty">Nothing is waiting on you.</p>
      )}
      <h2>
        All runs <em>{allRuns.length}</em>
      </h2>
      {allRuns.length ? <RunList runs={allRuns} /> : <p className="empty">No other runs.</p>}
    </>
  );
}

function RunList({ runs }: { runs: NonNullable<ReturnType<typeof useRuns>['data']> }) {
  return (
    <ul className="list">
      {runs.map((run) => (
        <RunRow key={run.id} run={run} />
      ))}
    </ul>
  );
}
