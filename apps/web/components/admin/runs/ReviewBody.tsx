/** What a person reviews: the plan or the diff, the tests, the checks and the findings. Plain text only. */
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { RunDetail } from '#contracts/api/console.ts';

export function ReviewBody({ detail }: { detail: RunDetail }) {
  const { plan } = detail;
  return (
    <Stack spacing={2}>
      {plan && (
        <Section
          title="Plan"
          lines={[
            plan.summary,
            ...plan.steps.map((step, i) => `${i + 1}. ${step}`),
            `Files: ${plan.paths.join(', ')}`,
          ]}
        />
      )}
      <Section title="Tests" lines={detail.tests.map((test) => `${test.set}: ${test.path}`)} />
      <Section
        title="Checks"
        lines={detail.checks.map(
          (check) => `${check.passed ? 'Passed' : 'Failed'}: ${check.name}. ${check.detail}`,
        )}
      />
      <Section title="Findings" lines={detail.findings} />
      {detail.diff && (
        <Typography
          component="pre"
          sx={{
            fontFamily: 'monospace',
            m: 0,
            maxHeight: 400,
            overflow: 'auto',
            whiteSpace: 'pre-wrap',
          }}
        >
          {detail.diff}
        </Typography>
      )}
    </Stack>
  );
}

function Section({ title, lines }: { title: string; lines: string[] }) {
  return (
    <Stack>
      <Typography variant="subtitle2">{title}</Typography>
      {lines.length === 0 && <Typography color="text.secondary">None</Typography>}
      {lines.map((line, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: lines can repeat and never reorder.
        <Typography key={`${i}${line}`} sx={{ whiteSpace: 'pre-wrap' }} variant="body2">
          {line}
        </Typography>
      ))}
    </Stack>
  );
}
