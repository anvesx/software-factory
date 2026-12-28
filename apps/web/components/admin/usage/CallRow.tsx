/** One call: who asked, the cost, and the prompt as text, folded to 20 lines until opened. */
'use client';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import type { RunCallsView } from '#contracts/api/usage.ts';
import { costText, stageName, tokenText } from './format';

const FOLD = {
  display: '-webkit-box',
  overflow: 'hidden',
  WebkitBoxOrient: 'vertical',
  WebkitLineClamp: 20,
} as const;

export function CallRow({ call }: { call: RunCallsView['calls'][number] }) {
  const [open, setOpen] = useState(false);
  const long = call.prompt.split('\n').length > 20;
  const heading = `${stageName(call.stage)} · ${call.worker} · ${call.models.join(', ') || 'no model'}`;
  return (
    <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 1, p: 1.5 }}>
      <Typography variant="subtitle2">{heading}</Typography>
      <Typography color="text.secondary" variant="caption">
        {new Date(call.at).toLocaleString()} · {costText(call)} · {tokenText(call)}
        {call.tookMs === null ? '' : ` · ${call.tookMs} ms`}
      </Typography>
      {call.failed && <Typography color="error">Failed: {call.failed}</Typography>}
      <Typography
        component="pre"
        sx={{
          fontFamily: 'monospace',
          m: 0,
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          ...(open ? {} : FOLD),
        }}
      >
        {call.prompt}
      </Typography>
      {long && (
        <Button onClick={() => setOpen(!open)} size="small">
          {open ? 'Show less' : 'Show all'}
        </Button>
      )}
    </Box>
  );
}
