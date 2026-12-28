/** A drop-down of the five roles. `null` is a person who still waits for access. */
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import type { Role } from '#contracts/api/console.ts';
import { ROLES } from '#contracts/api/console.ts';

type Props = {
  value: Role | null;
  onChange: (role: Role) => void;
  disabled?: boolean;
  label: string;
};

export function RoleSelect({ value, onChange, disabled, label }: Props) {
  return (
    <Select
      disabled={disabled}
      displayEmpty
      inputProps={{ 'aria-label': label }}
      onChange={(event) => onChange(event.target.value as Role)}
      renderValue={(role) => role || 'Waiting for access'}
      size="small"
      value={value ?? ''}
    >
      {ROLES.map((role) => (
        <MenuItem key={role} value={role}>
          {role}
        </MenuItem>
      ))}
    </Select>
  );
}
