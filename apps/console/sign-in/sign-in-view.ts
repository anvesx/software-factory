/** The sign-in card: Google, or one button per local test name. */
import { esc, type View } from '../view.ts';

const button = (label: string, value = ''): string =>
  `<button type="button" class="btn pri big" data-do="sign-in"${value}>${label}</button>`;

export const signInView: View = ({ signInAs }) => {
  const google =
    '<p class="txt">Your Google Workspace account decides what you may do here.' +
    ' Google does the sign-in, so the factory never sees a password.</p>' +
    button('Sign in with Google');
  const names = signInAs
    .map((name) => button(`Sign in as ${esc(name)}`, ` data-value="${esc(name)}"`))
    .join('');
  return (
    '<div class="glass sicard"><div class="lab">Factory console</div>' +
    `<h1>Sign in to the factory</h1>${names ? `<div class="acts">${names}</div>` : google}</div>`
  );
};
