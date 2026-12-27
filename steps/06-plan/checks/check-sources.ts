/** Checks that what a study says about the code can be found where it points. */
import type { CommitSource, FileSource, Finding, Source } from '#contracts/handoff/plan-study.ts';
import type { GitRoom } from '#packages/git-room/room.ts';

export async function checkFindings(
  room: GitRoom,
  base: string,
  findings: Finding[],
): Promise<Finding[]> {
  const checked: Finding[] = [];
  for (const finding of findings) {
    if (finding.sources.length < 1) throw new Error(`"${finding.says}" has no source`);
    const sources = await Promise.all(
      finding.sources.map((source) => checkSource(room, base, source)),
    );
    checked.push({ says: finding.says, sources });
  }
  return checked;
}

async function checkSource(room: GitRoom, base: string, source: Source): Promise<Source> {
  if ('path' in source) return checkFileSource(room, base, source);
  return checkCommitSource(room, source);
}

async function checkFileSource(
  room: GitRoom,
  base: string,
  source: FileSource,
): Promise<FileSource> {
  const { path, quote } = source;
  let text: string;
  try {
    text = await room.git('show', `${base}:${path}`);
  } catch {
    throw new Error(`${path} is not in the code`);
  }
  if (quote.trim().length < 8) throw new Error(`"${quote}" is too short to be a source`);
  const lineNum = text.split('\n').findIndex((l) => l.includes(quote));
  if (lineNum < 0) throw new Error(`"${quote}" is not in ${path}`);
  return { path, line: lineNum + 1, quote };
}

async function checkCommitSource(room: GitRoom, source: CommitSource): Promise<CommitSource> {
  const { commit, quote } = source;
  if (!/^[0-9a-f]{7,40}$/.test(commit)) throw new Error(`${commit} is not a change in this code`);
  let exists: string;
  try {
    exists = await room.git('cat-file', '-t', commit);
  } catch {
    throw new Error(`${commit} is not a change in this code`);
  }
  if (exists.trim() !== 'commit') throw new Error(`${commit} is not a change in this code`);
  const title = (await room.git('log', '-1', '--format=%s', commit)).trim();
  if (title !== quote) throw new Error(`"${quote}" is not the title of ${commit}`);
  return source;
}
