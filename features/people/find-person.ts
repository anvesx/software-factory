/** Finds the person a route is about, and refuses when there is none. */
import { BadRequest } from '#contracts/api/http.ts';
import type { People, User } from '#contracts/ports/accounts/people.ts';
import { NoSuchPerson } from '#contracts/ports/accounts/people.ts';

export function personIdIn({ id }: Record<string, string>): string {
  if (!id) throw new BadRequest('Enter a person id.');
  return id;
}

export async function knownPerson(people: People, id: string): Promise<User> {
  const person = await people.get(id);
  if (!person) throw new NoSuchPerson();
  return person;
}
