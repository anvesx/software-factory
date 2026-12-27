// Shared row type and conversion for people stored in Postgres.
import type { User } from '#contracts/ports/accounts/people.ts';

export const USER_COLUMNS = 'id, email, name, role, active, created_at, last_sign_in_at';

export type UserRow = {
  id: string;
  email: string;
  name: string | null;
  role: string | null;
  active: boolean;
  created_at: string | Date;
  last_sign_in_at: string | Date | null;
};

export const toUser = (row: UserRow): User => ({
  id: row.id,
  email: row.email,
  name: row.name,
  role: row.role as User['role'],
  active: row.active,
  createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
  lastSignInAt:
    row.last_sign_in_at instanceof Date ? row.last_sign_in_at.toISOString() : row.last_sign_in_at,
});
