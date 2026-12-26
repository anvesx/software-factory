/** Reads "May change only": backticked paths, separated by commas or "and". */

// Each part between slashes has a character other than a dot, so no path can climb out.
const PATH = /^`((?:\.*[\w@-][\w@.-]*\/)*\.*[\w@-][\w@.-]*\/?)`$/;
const SEPARATOR = / ?, ?(?:and )?| and /;

/** The paths, or nothing at all with any other word, since it could take back what is listed. */
export function pathsIn(value: string): string[] | undefined {
  const parts = value.replace(/ ?\. ?$/, '').split(SEPARATOR);
  const paths = parts.map((part) => part.match(PATH)?.[1]);
  return paths.every((path) => path !== undefined) ? paths : undefined;
}
