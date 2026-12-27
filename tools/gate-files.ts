/** The quick half of the gate: size, folders, stepdown and imports, for the folders you name. */
import { checkImports } from './gates/imports/imports.ts';
import { checkFileSize } from './gates/size/file-size.ts';
import { checkFolderSize } from './gates/size/folder-size.ts';
import { checkStepdown } from './gates/stepdown/stepdown.ts';
import { sourceFiles } from './repo.ts';

const folders = process.argv.slice(2);
const files = sourceFiles().filter((file) =>
  folders.some((folder) => file.path.startsWith(folder)),
);
const reports = [checkFileSize, checkFolderSize, checkStepdown, checkImports].map((check) =>
  check(files),
);

for (const { name, checked, problems } of reports) {
  console.log(
    `${problems.length === 0 && checked > 0 ? 'pass' : 'FAIL'}  ${name} (${checked} checked)`,
  );
  for (const problem of problems) console.log(`      ${problem}`);
}
process.exitCode = reports.some((report) => report.problems.length > 0 || report.checked === 0)
  ? 1
  : 0;
