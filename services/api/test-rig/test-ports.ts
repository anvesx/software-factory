/** In-memory people, sessions and login, so any folder can test its routes on a real server. */
import type { Role } from '#contracts/api/console.ts';
import type { Login, SignInTry } from '#contracts/ports/accounts/login.ts';
import { LoginRefused } from '#contracts/ports/accounts/login.ts';
import type { People, User } from '#contracts/ports/accounts/people.ts';
import { NoSuchPerson, PersonExists } from '#contracts/ports/accounts/people.ts';
import type { Sessions } from '#contracts/ports/accounts/sessions.ts';

const HALF_DAY = 12 * 3600_000;
/** `rows` is open to tests, which change it the way an admin or a database update would. */
export function testPeople(now: () => Date) {
  const add = (email: string, role: Role | null, name: string | null = null): User => ({
    id: `id-${email.split('@')[0]}`,
    email,
    name,
    role,
    active: true,
    createdAt: now().toISOString(),
    lastSignInAt: null,
  });
  const rows: User[] = [
    add('ann@x.test', 'requester'),
    add('vic@x.test', 'viewer'),
    add('root@x.test', 'admin'),
  ];
  const people: People = {
    list: async () => rows,
    get: async (id) => rows.find((user) => user.id === id) ?? null,
    signIn: async (person) => {
      if (person.email === 'taken@x.test') throw new PersonExists(person.email);
      const user = rows.find((row) => row.email === person.email) ?? add(person.email, null);
      if (!rows.includes(user)) rows.push(user);
      return Object.assign(user, { name: person.name });
    },
    invite: async (email, role) => {
      if (rows.some((row) => row.email === email)) throw new PersonExists(email);
      return rows[rows.push(add(email, role)) - 1] as User;
    },
    change: async (id, change) => {
      const user = rows.find((row) => row.id === id);
      if (!user) throw new NoSuchPerson();
      return Object.assign(user, change);
    },
    history: async () => [],
  };
  return { people, rows };
}

export function testSessions(rows: User[], now: () => Date): Sessions {
  const open = new Map<string, { userId: string; until: number }>();
  let made = 0;
  return {
    start: async (userId) => {
      const secret = `secret${++made}`;
      open.set(secret, { userId, until: now().getTime() + HALF_DAY });
      return secret;
    },
    find: async (secret) => {
      const session = open.get(secret);
      if (!session || now().getTime() >= session.until) return null;
      return rows.find((user) => user.id === session.userId && user.active) ?? null;
    },
    end: async (secret) => void open.delete(secret),
    endAll: async (userId) => {
      for (const [secret, session] of open) if (session.userId === userId) open.delete(secret);
    },
  };
}

/** `finished` holds every try that came back, to prove the whole try survives the round trip. */
export function testLogin(finished: SignInTry[]): Login {
  return {
    knownPeople: ['ann@x.test'],
    startUrl: (attempt, hint) => `/auth/callback?state=${attempt.state}&who=${hint ?? ''}`,
    finish: async (url, attempt) => {
      finished.push(attempt);
      const email = url.searchParams.get('who') ?? '';
      if (email === 'bad@x.test') throw new LoginRefused('unknown person');
      return { subject: `google-${email}`, email, name: 'Ann' };
    },
  };
}
