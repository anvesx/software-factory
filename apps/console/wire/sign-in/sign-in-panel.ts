/** The side panel of the sign-in system: who is signed in here, and nothing the server cannot know. */
import { facts, words } from '../connect/shared/pieces.ts';

type Person = { email: string; role: string };

export function signInPanel(me: Person | null) {
  const body = me
    ? facts([
        ['Signed in as', me.email],
        ['Role', me.role],
      ]) + words('Google checks who you are. An admin gives you a role on the Access screen.')
    : words('Nobody is signed in.');
  return { icon: 'key', title: 'Sign-in', tag: 'Google', body, foot: '' };
}
