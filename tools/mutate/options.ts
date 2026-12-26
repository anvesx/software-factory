/** Reads the command line of the mutation tool. */
import { parseArgs } from 'node:util';

export interface Options {
  files: string[];
  /** The percentage of breaks the tests must notice. */
  atLeast: number;
  /** A test run gets at least this long before it counts as endless. */
  minSeconds: number;
}

/** The run could prove nothing. The message says why. */
export class CannotRun extends Error {
  override name = 'CannotRun';
}

export function readOptions(args: string[]): Options {
  const { values, positionals } = parse(args);
  if (positionals.length === 0) throw new CannotRun('Name at least one file to break.');
  const atLeast = wholeNumber('--at-least', values['at-least']);
  if (atLeast > 100) throw new CannotRun('--at-least is a percentage, so at most 100.');
  const minSeconds = wholeNumber('--min-seconds', values['min-seconds']);
  return { files: [...new Set(positionals)], atLeast, minSeconds };
}

function parse(args: string[]) {
  const options = {
    'at-least': { type: 'string', default: '80' },
    'min-seconds': { type: 'string', default: '10' },
  } as const;
  try {
    return parseArgs({ args, options, allowPositionals: true });
  } catch (error) {
    throw new CannotRun((error as Error).message);
  }
}

function wholeNumber(name: string, text: string): number {
  if (!/^\d+$/.test(text)) throw new CannotRun(`${name} must be a whole number, not "${text}".`);
  return Number(text);
}
