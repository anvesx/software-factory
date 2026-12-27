/** The Stepdown Rule: a function names its steps, and each step sits directly below it.
 * Read from top to bottom, a file goes from the whole story to its details. */
import { parseSync } from 'oxc-parser';
import { isBorrowed } from '../borrowed.ts';
import type { GateReport, SourceFile } from '../types.ts';
import type { Unit } from './units.ts';
import { storiesIn } from './units.ts';

export function checkStepdown(files: SourceFile[]): GateReport {
  const sources = files.filter((file) => /\.[jt]s$/.test(file.path) && !isBorrowed(file.path));
  return { name: 'stepdown', checked: sources.length, problems: sources.flatMap(problemsIn) };
}

function problemsIn(file: SourceFile): string[] {
  const { program, errors } = parseSync(file.path, file.text);
  if (errors[0]) return [`${file.path} cannot be read: ${errors[0].message}`];
  const at = (unit: Unit) => `${file.path}:${file.text.slice(0, unit.start).split('\n').length}`;
  return storiesIn(program).flatMap((story) =>
    story.flatMap((step) => {
      const problem = misplaced(step, story);
      return problem ? [`${at(step)} ${step.name} ${problem}`] : [];
    }),
  );
}

function misplaced(step: Unit, story: Unit[]): string | null {
  const caller = step.isStep ? firstCaller(step, story) : undefined;
  if (!caller) return null;
  if (caller.start > step.start) return `sits above ${caller.name}, which calls it`;
  const stranger = strangerBetween(caller, step, story);
  return stranger ? `is cut off from ${caller.name} by ${stranger.name}` : null;
}

/** Functions that call each other in a circle have no order, so those callers do not count. */
function firstCaller(step: Unit, story: Unit[]): Unit | undefined {
  const below = reachedFrom(step, story);
  return story.find((unit) => unit.uses.has(step.name) && unit !== step && !below.has(unit));
}

function reachedFrom(start: Unit, story: Unit[]): Set<Unit> {
  const reached = new Set<Unit>();
  const waiting = [start];
  for (let unit = waiting.pop(); unit; unit = waiting.pop()) {
    const next = story.filter((other) => unit?.uses.has(other.name) && !reached.has(other));
    for (const other of next) reached.add(other);
    waiting.push(...next);
  }
  return reached;
}

/** Something between a caller and its step that is no part of the caller's own story. */
function strangerBetween(caller: Unit, step: Unit, story: Unit[]): Unit | undefined {
  const own = reachedFrom(caller, story);
  return story.find(
    (unit) => unit.isStep && unit.start > caller.start && unit.start < step.start && !own.has(unit),
  );
}
