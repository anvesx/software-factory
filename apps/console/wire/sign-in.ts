import { escaped } from './words.ts';

const BUTTON = /(<div class="sg-act[^>]*>)<button.*?<\/button>(<\/div>)/s;
const LINE = /Your Google Workspace account decides.*?password\./s;
const NOTES = /<span class="lab">acme\.example accounts only<\/span>/;

const person = (email: string) =>
  `<button type="button" class="btn pri" data-do="signin:${escaped(email)}">` +
  `Sign in as ${escaped(email)}</button>`;

/**
 * The sign-in screen as designed, minus the demo company. A factory on one machine has test people
 * instead of Google, so it shows one button for each. The design's script fills the button it calls
 * `.sg-go`, so a hidden one stays for it.
 */
export function signInPicker(html: string, signInAs: string[]): string {
  const page = html
    .replace('Factory console · acme', 'Factory console')
    .replace(NOTES, '')
    .replace('A session lasts 8 hours', 'You stay signed in until you close the browser');
  if (signInAs.length === 0) return page;
  const people = signInAs.map(person).join('');
  const hidden = '<span class="sg-go" hidden></span>';
  return page
    .replace(BUTTON, (_all, open, close) => `${open}${people}${hidden}${close}`)
    .replace(LINE, 'This factory runs on your machine and uses test people. Pick who you are.');
}
