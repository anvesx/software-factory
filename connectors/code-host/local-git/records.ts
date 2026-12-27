/** Pull request records: one JSON file each, named by its number. */
import { mkdir, readdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { PullRequest } from '#contracts/ports/work/code-host.ts';
import { MissingPullRequest } from './errors.ts';

export type Stored = PullRequest & { comments: { text: string }[] };

export function recordsIn(dir: string) {
  const fileOf = (number: number) => path.join(dir, `${number}.json`);

  const read = async (number: number): Promise<Stored> => {
    const text = await readFile(fileOf(number), 'utf8').catch((error) => {
      if (error.code === 'ENOENT') throw new MissingPullRequest(number);
      throw error;
    });
    return JSON.parse(text);
  };

  const all = async (): Promise<Stored[]> => {
    await mkdir(dir, { recursive: true });
    const numbers = (await readdir(dir)).flatMap((name) => /^(\d+)\.json$/.exec(name)?.[1] ?? []);
    return Promise.all(numbers.map((number) => read(Number(number))));
  };

  /** Renamed into place, so a crash never leaves half a record. */
  const save = async (record: Stored): Promise<void> => {
    const file = fileOf(record.number);
    await writeFile(`${file}.tmp`, JSON.stringify(record, null, 2));
    await rename(`${file}.tmp`, file);
  };

  return { fileOf, read, all, save };
}
