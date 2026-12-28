/** Four numbers for the period. A missing number says "No data", never 0. */
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { UsageView } from '#contracts/api/usage.ts';
import { costText, percent, tokenText, usd } from './format';

type Item = { title: string; value: string; note?: string };

export function StatCards({ view }: { view: UsageView }) {
  const machine =
    view.machineMicrosPerMonth === null ? 'Not set' : `${usd(view.machineMicrosPerMonth)} a month`;
  const items: Item[] = [
    {
      title: 'Solved',
      value: String(view.solved),
      note: `${view.started} started, ${view.notSolved} not solved`,
    },
    { title: 'Success rate', value: percent(view.successRate) },
    { title: 'Cost per solved', value: usd(view.microsPerSolved) },
    {
      title: 'Total cost',
      value: costText(view.total),
      note: `${tokenText(view.total)}. Machine: ${machine}`,
    },
  ];
  return (
    <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
      {items.map((item) => (
        <Card key={item.title} sx={{ flex: 1 }} variant="outlined">
          <CardContent>
            <Typography color="text.secondary" variant="body2">
              {item.title}
            </Typography>
            <Typography variant="h5">{item.value}</Typography>
            <Typography color="text.secondary" variant="caption">
              {item.note}
            </Typography>
          </CardContent>
        </Card>
      ))}
    </Stack>
  );
}
