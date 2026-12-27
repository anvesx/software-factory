/** The two rules no established tool can check: folder size and the Stepdown Rule.
 * `pnpm shape` checks the repo, `pnpm shape steps/06-plan` checks one folder. */
import { checkSize } from './gates/size/size.ts';
import { checkStepdown } from './gates/stepdown/stepdown.ts';
import { sourceFiles } from './repo.ts';
import { report } from './report.ts';

const folders = process.argv.slice(2);
const files = sourceFiles().filter(isAskedFor);

report([checkSize(files), checkStepdown(files)]);

function isAskedFor(file: { path: string }): boolean {
  return folders.length === 0 || folders.some((folder) => file.path.startsWith(folder));
}
