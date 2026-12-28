/** One person's changes, newest first, with who made each and the local time. */
'use client';
import Alert from '@mui/material/Alert';
import Drawer from '@mui/material/Drawer';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Typography from '@mui/material/Typography';
import { useHistory } from './usePeople';

type Props = { id: string | null; onClose: () => void };

export function HistoryDrawer({ id, onClose }: Props) {
  const { data, error } = useHistory(id);
  return (
    <Drawer anchor="right" onClose={onClose} open={id !== null}>
      <Typography sx={{ p: 2, width: 360 }} variant="h6">
        History
      </Typography>
      {error && <Alert severity="error">{error.message}</Alert>}
      {data?.events.length === 0 && <Typography sx={{ px: 2 }}>No changes recorded</Typography>}
      <List>
        {data?.events.map((event) => (
          <ListItem key={event.at + event.note}>
            <ListItemText
              primary={event.note}
              secondary={`${event.by} · ${new Date(event.at).toLocaleString()}`}
            />
          </ListItem>
        ))}
      </List>
    </Drawer>
  );
}
