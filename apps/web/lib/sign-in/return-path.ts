/** Sends a signed-out person to sign in, and remembers the page they were on for this tab. */

const KEY = 'os_return';
const NOT_PAGES = /^\/(?:$|(?:signin|auth|api)(?:[/?#]|$))/;
let leaving = false;

/** Several refused requests arrive together, so only the first one moves the browser. */
export function leaveToSignIn() {
  const { pathname, search } = window.location;
  if (leaving || pathname === '/signin') return;
  remember(pathname + search);
  goToSignIn();
}

function remember(path: string) {
  try {
    window.sessionStorage.setItem(KEY, path);
  } catch {
    return; /* Storage may be blocked; signing in still works. */
  }
}

export function goToSignIn() {
  leaving = true;
  // The Back button can bring this very page back, and it must be able to leave again.
  window.addEventListener('pageshow', () => (leaving = false), { once: true });
  window.location.assign('/signin');
}

/** The page to go back to, if there is one. */
export function pendingPath(): string | null {
  try {
    return ownPath(window.sessionStorage.getItem(KEY));
  } catch {
    return null; /* Storage may be blocked; then the person lands on the first page. */
  }
}

/** One slash and no backslash or control character: browsers read those as another site. */
export function ownPath(value: string | null): string | null {
  if (!value || !/^\/(?!\/)[^\\\p{Cc}]*$/u.test(value)) return null;
  return NOT_PAGES.test(value) ? null : value;
}

/** The person is back, so the next visit to the first page stays there. */
export function forgetPath() {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    return; /* Storage is blocked, so nothing was kept. */
  }
}
