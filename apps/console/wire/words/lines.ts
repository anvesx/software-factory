import type { RunDetail } from '#contracts/api/console.ts';
import type { Line, Stages } from './types.ts';

type Said = { stage: string; kind: Line['kind']; text: string; x?: 1 };

/** Everything the server says a run did, as stream lines, oldest first. */
export function linesOf(run: RunDetail, stages: Stages, start: number): Line[] {
  const lastSeen = (stage: string) =>
    run.stages.find((one) => one.id === stage)?.startedAt ?? run.updatedAt;

  const line = (at: string, said: Said): Line[] => {
    const stage = stages[said.stage];
    if (!stage) return [];
    const t = Math.max(0, Date.parse(at) / 1000 - start);
    return [{ t, seg: stage.i, agent: stage.agents[0] ?? 'Factory', ...said }];
  };
  const say = (said: Said) => line(lastSeen(said.stage), said);

  return [
    ...run.notes.flatMap((note) =>
      line(note.at, {
        stage: 'build',
        kind: 'note',
        text: `${note.author} to the builder: ${note.text} (${note.read ? 'read' : 'not read yet'})`,
      }),
    ),
    ...run.history
      .filter((event) => event.note)
      .flatMap((event) => {
        const text = event.actor.includes('@') ? `${event.actor}: ${event.note}` : event.note;
        return line(event.at, { stage: event.stage, kind: 'note', text });
      }),
    ...run.tests.flatMap((one) =>
      say({ stage: 'spec', kind: 'edit', text: `Wrote the ${one.set} test \`${one.path}\`` }),
    ),
    ...run.checks.flatMap(({ name, passed, detail }) => {
      const text = passed ? `${name} passed` : `${name} failed: ${detail}`;
      return say({ stage: 'verify', kind: passed ? 'pass' : 'fail', text });
    }),
    ...run.findings.flatMap((text) => say({ stage: 'review', kind: 'note', text })),
    ...run.questions.flatMap((text) =>
      say({ stage: run.stage, kind: 'note', text: `Question: ${text}`, x: 1 }),
    ),
  ].sort((a, b) => a.t - b.t);
}
