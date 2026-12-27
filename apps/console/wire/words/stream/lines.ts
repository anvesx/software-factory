/** Turns what the server says a run did into the lines of the agent streams, oldest first. */
import type { RunDetail } from '#contracts/api/console.ts';
import type { Line, Stages } from '../types.ts';

type Said = { stage: string; kind: Line['kind']; text: string; x?: 1 };
type Writer = {
  /** A line at a known time. A stage the console does not have gives none. */
  line(at: string, said: Said): Line[];
  /** A line at the time its stage started. */
  say(said: Said): Line[];
};

export function linesOf(run: RunDetail, stages: Stages, start: number): Line[] {
  const writer = writerFor(run, stages, start);
  return [
    ...noteLines(run, writer),
    ...historyLines(run, writer),
    ...testLines(run, writer),
    ...checkLines(run, writer),
    ...findingLines(run, writer),
    ...questionLines(run, writer),
  ].sort((a, b) => a.t - b.t);
}

function writerFor(run: RunDetail, stages: Stages, start: number): Writer {
  const lastSeen = (stage: string) =>
    run.stages.find((one) => one.id === stage)?.startedAt ?? run.updatedAt;
  const line = (at: string, said: Said): Line[] => {
    const stage = stages[said.stage];
    if (!stage) return [];
    const t = Math.max(0, Date.parse(at) / 1000 - start);
    return [{ t, seg: stage.i, agent: stage.agents[0] ?? 'Factory', ...said }];
  };
  return { line, say: (said) => line(lastSeen(said.stage), said) };
}

function noteLines({ notes }: RunDetail, { line }: Writer): Line[] {
  return notes.flatMap((note) =>
    line(note.at, {
      stage: 'build',
      kind: 'note',
      text: `${note.author} to the builder: ${note.text} (${note.read ? 'read' : 'not read yet'})`,
    }),
  );
}

function historyLines({ history }: RunDetail, { line }: Writer): Line[] {
  return history
    .filter((event) => event.note)
    .flatMap((event) => {
      const text = event.actor.includes('@') ? `${event.actor}: ${event.note}` : event.note;
      return line(event.at, { stage: event.stage, kind: 'note', text });
    });
}

function testLines({ tests }: RunDetail, { say }: Writer): Line[] {
  return tests.flatMap((one) =>
    say({ stage: 'spec', kind: 'edit', text: `Wrote the ${one.set} test \`${one.path}\`` }),
  );
}

function checkLines({ checks }: RunDetail, { say }: Writer): Line[] {
  return checks.flatMap(({ name, passed, detail }) => {
    const text = passed ? `${name} passed` : `${name} failed: ${detail}`;
    return say({ stage: 'verify', kind: passed ? 'pass' : 'fail', text });
  });
}

function findingLines({ findings }: RunDetail, { say }: Writer): Line[] {
  return findings.flatMap((text) => say({ stage: 'review', kind: 'note', text }));
}

function questionLines({ questions, stage }: RunDetail, { say }: Writer): Line[] {
  return questions.flatMap((text) => say({ stage, kind: 'note', text: `Question: ${text}`, x: 1 }));
}
