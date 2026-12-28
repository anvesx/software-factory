/** Loads one run and shows its environment, stages and outputs. */
'use client';
import useSWR from 'swr';
import type { RunDetail } from '#contracts/api/console.ts';
import { LoadError } from '@/components/trace/LoadError';
import { delay, useElapsed, useTrace } from '@/components/trace/useTrace';
import { api } from '@/lib/api';
import { Environment } from './Environment';
import { Outputs } from './Outputs';
import { StageList } from './StageList';

/** Declared here, not inline: SWR restarts its timer whenever this changes. */
function pollEvery(run: RunDetail | undefined) {
  return run ? delay(run.status) : 5000;
}

export function RunSections({ runId }: { runId: string }) {
  const run = useSWR(`/api/runs/${runId}`, (path: string) => api<RunDetail>(path), {
    refreshInterval: pollEvery,
  });
  const trace = useTrace(runId);
  const elapsed = useElapsed(trace.data?.now, trace.data?.status === 'working');
  const retry = () => void Promise.all([run.mutate(), trace.mutate()]);
  const failed = run.error || trace.error;
  return (
    <>
      {failed && (
        <section>
          <LoadError retry={retry} text="The run details could not load." />
        </section>
      )}
      {!failed && (!run.data || !trace.data) && (
        <section>
          <p className="empty">Loading details…</p>
        </section>
      )}
      {run.data && <Environment elapsed={elapsed} run={run.data} trace={trace.data} />}
      {trace.data && <StageList elapsed={elapsed} view={trace.data} />}
      {run.data && <Outputs run={run.data} />}
    </>
  );
}
