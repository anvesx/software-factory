/** Tells whether a file sits in one of the allowed files or folders. */

export function isInside(file: string, allowed: string): boolean {
  const folder = allowed.replace(/\/+$/, '');
  return file === folder || file.startsWith(`${folder}/`);
}

export function isInsideAny(file: string, allowed: readonly string[]): boolean {
  return allowed.some((each) => isInside(file, each));
}
