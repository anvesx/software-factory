/** Validates a note file name and writes it to the notes folder. */
import { writeFile } from 'node:fs/promises';
import path from 'node:path';

/** Writes the file to the notes folder and returns the validated name. */
export async function writeNoteFile(
  notesDir: string,
  file: { name: string; text: string },
): Promise<string> {
  if (!validName(file.name)) throw new Error(`Invalid file name: ${file.name}`);
  const filePath = path.join(notesDir, file.name);
  await writeFile(filePath, file.text);
  return file.name;
}

/** A valid name is letters, digits, '.', '_', '-', not starting with '.', ending with '.md'. */
function validName(name: string): boolean {
  return /^[A-Za-z0-9._-]+\.md$/.test(name) && !name.startsWith('.');
}
