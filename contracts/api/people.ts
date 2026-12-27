/** What the Users page receives and sends. */
import type { PersonEvent, User, UserChange } from '../ports/accounts/people.ts';
import type { Role } from './console.ts';

/** GET /api/people. `you` marks the person who asks. */
export type PeopleView = { people: (User & { you: boolean })[] };
/** POST /api/people */
export type InviteBody = { email: string; role: Role };
/** POST /api/people/:id */
export type ChangeBody = UserChange;
/** GET /api/people/:id/history */
export type HistoryView = { events: PersonEvent[] };
