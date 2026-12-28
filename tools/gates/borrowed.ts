/** Files we took from someone else and keep as they are, so our own style rules do not apply. */
const BORROWED = [
  'packages/plan-text/spec-kit/', // the templates of GitHub's Spec Kit
];

export function isBorrowed(path: string): boolean {
  return BORROWED.some((folder) => path.startsWith(folder));
}
