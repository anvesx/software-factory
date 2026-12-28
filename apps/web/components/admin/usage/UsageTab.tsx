/** Usage tab: the range, four numbers, cost bars and the runs. */
'use client';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import type { UsageDays } from '#contracts/api/usage.ts';
import { USAGE_DAYS } from '#contracts/api/usage.ts';
import { CostBars } from './CostBars';
import { RunCalls } from './RunCalls';
import { StatCards } from './StatCards';
import { UsageRuns } from './UsageRuns';
import { useUsage } from './useUsage';

export function UsageTab() {
  const [days, setDays] = useState<UsageDays>(30);
  const [runId, setRunId] = useState<string | null>(null);
  const { data, error } = useUsage(days);
  const empty = data && data.started === 0 && data.total.micros === 0;
  return (
    <Stack spacing={3}>
      <ToggleButtonGroup
        exclusive
        onChange={(_, next: UsageDays | null) => next && setDays(next)}
        size="small"
        value={days}
      >
        {USAGE_DAYS.map((choice) => (
          <ToggleButton key={choice} value={choice}>
            {choice} days
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
      {error && <Alert severity="error">{error.message}</Alert>}
      {empty && <Typography>No runs or calls in this period.</Typography>}
      {data && !empty && (
        <>
          <StatCards view={data} />
          <CostBars view={data} />
          <UsageRuns onOpen={setRunId} runs={data.runs} />
        </>
      )}
      <RunCalls onClose={() => setRunId(null)} runId={runId} />
    </Stack>
  );
}
