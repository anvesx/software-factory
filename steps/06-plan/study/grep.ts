/** Finds the files of one commit that hold any of the given words. */
import type { GitRoom } from '#packages/git-room/room.ts';

/** `where` is a git path pattern, such as '*.md'. */
export async function filesHolding(
  room: GitRoom,
  base: string,
  words: string[],
  ...where: string[]
): Promise<string[]> {
  const asked = words.flatMap((word) => ['-e', word]);
  try {
    const found = await room.git('grep', '-l', '-I', '-F', ...asked, base, '--', ...where);
    return found
      .split('\n')
      .filter(Boolean)
      .map((line) => line.slice(base.length + 1));
  } catch (error) {
    if (foundNothing(error)) return [];
    throw error;
  }
}

/** git grep ends with exit code 1 when nothing matches. */
function foundNothing(error: unknown): boolean {
  return error instanceof Error && 'code' in error && error.code === 1;
}
