/** Whether the factory runs, and who stopped it, when and why. */
'use client';
import Typography from '@mui/material/Typography';
import type { useFactory } from './useFactory';

export function FactoryStatus({ data }: { data: ReturnType<typeof useFactory>['data'] }) {
  if (!data) return null;
  return (
    <>
      <Typography variant="h6">{data.stopped ? 'Factory stopped' : 'Factory running'}</Typography>
      {data.stopped && (
        <Typography>
          By {data.by} at {data.at && new Date(data.at).toLocaleString()}. {data.note}
        </Typography>
      )}
    </>
  );
}
