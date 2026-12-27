// What a person sees when they may not read the plan yet: a way to sign in that leads back here.
import { RETURN_TO } from '../sign-in/return-to.ts';
import { byId } from './elements.ts';

/** Shows the sign-in link, remembers this page for afterwards, and returns the words to show. */
export function askToSignIn(waiting: string | null): string {
  sessionStorage.setItem(RETURN_TO, location.pathname + location.search);
  byId('sign-in', HTMLElement).hidden = false;
  return waiting
    ? `${waiting} has no role yet. Ask an admin for one.`
    : 'Sign in to read this plan.';
}
