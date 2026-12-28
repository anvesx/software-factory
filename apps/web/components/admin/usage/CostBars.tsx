/** Cost by model and by step as bars. x-charts is not installed, so these are MUI progress bars. */
import Box from '@mui/material/Box';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { UsageView } from '#contracts/api/usage.ts';
import type { Cost } from '#contracts/ports/accounts/usage.ts';
import { costText, stageName } from './format';

type Bar = { name: string; cost: Cost };

export function CostBars({ view }: { view: UsageView }) {
  const models = view.models.map((row) => ({ name: row.model, cost: row }));
  const stages = view.stages.map((row) => ({ name: stageName(row.stage), cost: row }));
  return (
    <Stack direction={{ xs: 'column', md: 'row' }} spacing={4}>
      <Bars bars={models} title="Cost by model" />
      <Bars bars={stages} title="Cost by step" />
    </Stack>
  );
}

function Bars({ title, bars }: { title: string; bars: Bar[] }) {
  const top = Math.max(1, ...bars.map((bar) => bar.cost.micros));
  return (
    <Box sx={{ flex: 1 }}>
      <Typography variant="subtitle1">{title}</Typography>
      {bars.length === 0 && <Typography color="text.secondary">No data</Typography>}
      {bars.map((bar) => (
        <Box key={bar.name} sx={{ my: 1 }}>
          <Typography variant="body2">
            {bar.name}: {costText(bar.cost)}
          </Typography>
          <LinearProgress value={(bar.cost.micros / top) * 100} variant="determinate" />
        </Box>
      ))}
    </Box>
  );
}
