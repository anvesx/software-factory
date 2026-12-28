/** The three reading tools as the model sees them. A failure is told to the model, never thrown. */
import { FunctionTool } from '@google/adk';
import { z } from 'zod';
import { searchText } from './search-text.ts';
import { listFiles, readText } from './tools.ts';

/** `root` is the real path of the only folder the model may read. */
export function modelTools(root: string) {
  return [
    new FunctionTool({
      name: 'list_files',
      description: 'Lists files in a folder.',
      parameters: z.object({ path: z.string() }),
      execute: async ({ path }) =>
        catchError(() => listFiles(root, path).then((files) => ({ files }))),
    }),
    new FunctionTool({
      name: 'read_file',
      description: 'Reads a file in the folder.',
      parameters: z.object({ path: z.string() }),
      execute: async ({ path }) =>
        catchError(() => readText(root, path).then((text) => ({ text }))),
    }),
    new FunctionTool({
      name: 'search_text',
      description: 'Searches for text in files.',
      parameters: z.object({ term: z.string(), path: z.string() }),
      execute: async ({ term, path }) =>
        catchError(() => searchText(root, term, path).then((matches) => ({ matches }))),
    }),
  ];
}

/** The model must see why a tool failed, so it can try something else. */
function catchError<T>(run: () => Promise<T>): Promise<{ result: T } | { error: string }> {
  return run()
    .then((result) => ({ result }))
    .catch((thrown) => ({ error: messageOf(thrown) }));
}

export function messageOf(thrown: unknown): string {
  return thrown instanceof Error ? thrown.message : String(thrown);
}
