/** One line of feedback: an error, a success, a warning or a plain note. */
import type { ReactNode } from 'react';

type Severity = 'success' | 'error' | 'warning' | 'info';

type Props = { severity: Severity; children: ReactNode; retry?: () => void };

const CLASS = { error: 'error-note', warning: 'warn', success: 'hint', info: 'hint' } as const;

export function Notice({ severity, children, retry }: Props) {
  return (
    <p className={CLASS[severity]} role={severity === 'error' ? 'alert' : 'status'}>
      {children}
      {retry && (
        <>
          {' '}
          <button type="button" className="linkish" onClick={retry}>
            Retry
          </button>
        </>
      )}
    </p>
  );
}
