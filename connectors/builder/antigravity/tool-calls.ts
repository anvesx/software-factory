/** Tool calls the SDK knows, as the model would send them. */
import type { Part } from './fake-gemini.ts';

const words = { Instruction: 'x', Description: 'x', toolAction: 'x', toolSummary: 'x' };

export function createFile(file: string, text: string): Part[] {
  return call('write_to_file', {
    TargetFile: file,
    CodeContent: text,
    Overwrite: true,
    IsArtifact: false,
  });
}

function call(name: string, args: Part): Part[] {
  return [{ functionCall: { name, args: { ...words, ...args } } }];
}

export function viewFile(file: string): Part[] {
  return call('view_file', { AbsolutePath: file });
}

export function editLineOne(file: string, from: string, to: string): Part[] {
  return call('replace_file_content', {
    TargetFile: file,
    StartLine: 1,
    EndLine: 1,
    TargetContent: from,
    ReplacementContent: to,
    AllowMultiple: false,
  });
}

export function search(folder: string, text: string): Part[] {
  return call('grep_search', { SearchPath: folder, Query: text, MatchPerLine: true });
}

export function listFolder(folder: string): Part[] {
  return call('list_dir', { DirectoryPath: folder });
}

export function findByName(folder: string, pattern: string): Part[] {
  return call('find_by_name', { SearchDirectory: folder, Pattern: pattern });
}
