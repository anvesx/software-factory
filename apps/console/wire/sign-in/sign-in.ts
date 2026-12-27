/** Fills the sign-in screen with what is true for this factory. */
import { escaped } from '../words/rule.ts';

const BUTTON = /(<div class="sg-act[^>]*>)<button.*?<\/button>(<\/div>)/s;
const LINE = /Your Google Workspace account decides.*?password\./s;
const NOTES = /<span class="lab">acme\.example accounts only<\/span>/;

const REAL_LINE =
  'Google does the sign-in, so the factory never sees a password. An admin decides what you may do here.';
const TEST_LINE = 'This factory runs on your machine and uses test people. Pick who you are.';

/** Who the sign-in screen is for. `waiting` is a person who signed in but has no role yet. */
export type SignInFacts = { signInAs: string[]; waiting: string | null };

/**
 * The sign-in screen as designed, minus the demo company. With test people it shows one button for
 * each instead of Google. The design's script fills the button it calls `.sg-go`, so a hidden one
 * stays for it.
 */
export function signInPicker(html: string, { signInAs, waiting }: SignInFacts): string {
  const usesTestPeople = signInAs.length > 0;
  const usualLine = usesTestPeople ? TEST_LINE : REAL_LINE;
  const page = html
    .replace('Factory console · acme', 'Factory console')
    .replace(NOTES, '')
    .replace('A session lasts 8 hours', 'A session lasts 12 hours')
    .replace('Roles a Workspace group can give you', 'Roles an admin can give you')
    .replace(LINE, () => (waiting ? needsRole(waiting) : usualLine));
  if (!usesTestPeople) return page;
  const people = signInAs.map(person).join('');
  const hidden = '<span class="sg-go" hidden></span>';
  return page.replace(BUTTON, (_all, open, close) => `${open}${people}${hidden}${close}`);
}

function needsRole(email: string): string {
  return `${escaped(email)} is signed in. An admin must give you a role.`;
}

function person(email: string): string {
  return (
    `<button type="button" class="btn pri" data-do="signin:${escaped(email)}">` +
    `Sign in as ${escaped(email)}</button>`
  );
}
