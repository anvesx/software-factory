/** What the run needs from a person, and why the last run request failed. */
'use client';
import type { Action } from '#contracts/api/actions.ts';
import { Gate } from './Gate';
import type { useRun } from './useRun';
import type { RunAction } from './useRunAction';

type Props = { run: ReturnType<typeof useRun>; allowed: Action[]; action: RunAction };

export function RunNotices({ run, allowed, action }: Props) {
  return (
    <>
      {run.error && (
        <p className="error-note" role="alert">
          The run could not load.{' '}
          <button className="btn ghost sm" onClick={() => void run.mutate()} type="button">
            Retry
          </button>
        </p>
      )}
      {action.error && (
        <p className="error-note" role="alert">
          {action.error}
        </p>
      )}
      {run.data && <Gate run={run.data} allowed={allowed} action={action} />}
    </>
  );
}
