/** What the Users page receives and sends. */
import type { PersonEvent, User, UserChange } from '../ports/accounts/people.ts';

/** GET /api/people. `you` marks the person who asks. POST `{ email, role }` to it to invite one. */
export type PeopleView = { people: (User & { you: boolean })[] };
/** POST /api/people/:id */
export type ChangeBody = UserChange;
/** GET /api/people/:id/history */
export type HistoryView = { events: PersonEvent[] };
