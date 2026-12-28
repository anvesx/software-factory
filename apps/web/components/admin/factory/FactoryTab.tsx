/** Factory tab: who stopped it and when, and Stop or Start after a confirmation. */
'use client';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { FactoryDialog } from './FactoryDialog';
import { FactoryStatus } from './FactoryStatus';
import { useFactorySwitch } from './useFactorySwitch';

export function FactoryTab() {
  const factory = useFactorySwitch();
  const { data, error, problem, stopped, setAsking } = factory;
  return (
    <Stack spacing={2} sx={{ alignItems: 'start' }}>
      {(error || problem) && <Alert severity="error">{problem ?? error?.message}</Alert>}
      <FactoryStatus data={data} />
      <Button
        color={stopped ? 'primary' : 'error'}
        disabled={!data}
        onClick={() => setAsking(true)}
        variant="contained"
      >
        {stopped ? 'Start' : 'Stop'} the factory
      </Button>
      <FactoryDialog factory={factory} />
    </Stack>
  );
}
