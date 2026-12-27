/** The people of a test factory, and a sign-in that believes whoever they say they are. */
import { localPerson } from '#connectors/login/local-person/local-person.ts';
import { postgresPeople } from '#connectors/people/postgres/postgres-people.ts';
import { openDatabase } from '../server/database.ts';

const PEOPLE = [
  { email: 'owner@factory.local', name: 'Owner', role: 'owner' },
  { email: 'approver@factory.local', name: 'Approver', role: 'owner' },
  { email: 'viewer@factory.local', name: 'Viewer', role: 'viewer' },
  { email: 'admin@factory.local', name: 'Admin', role: 'admin' },
] as const;

export function testLogin(port: number) {
  const people = PEOPLE.map(({ email, name }) => ({ subject: email, email, name }));
  return localPerson({ people, callbackUrl: `http://localhost:${port}/auth/callback` });
}

export async function addPeople(database: string) {
  const pool = await openDatabase(database);
  const people = postgresPeople({ pool, now: () => new Date() });
  for (const { email, role } of PEOPLE) await people.invite(email, role, 'test');
  await pool.end();
}
