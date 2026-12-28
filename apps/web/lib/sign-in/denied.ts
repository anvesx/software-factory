/** What a person reads when the backend turned their sign-in away with `/signin?denied=<cause>`. */

const SENTENCES: Record<string, string> = {
  expired: 'That sign-in ran out of time or began in another window. Please start again.',
  refused: 'Google did not confirm an account that may use Company OS.',
  disabled: 'An admin switched this account off. Ask an admin to turn it on again.',
  conflict: 'This email address already belongs to another account here. Ask an admin for help.',
};

export function deniedText(cause: string | null): string | null {
  if (cause === null) return null;
  const known = Object.hasOwn(SENTENCES, cause) ? SENTENCES[cause] : undefined;
  return known ?? 'Signing in did not work. Please try again.';
}
