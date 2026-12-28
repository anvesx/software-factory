/** All ten stages. A reached one opens its card in the thread's trace. */
import type { TraceStage, TraceView } from '#contracts/api/trace.ts';
import { showStage } from '@/components/trace/focus';
import { mmss, secondsOf, stateOf } from '@/components/trace/headline';
import { Mark } from '@/components/trace/stage/Mark';
import { STAGES } from '@/components/trace/stages';
import { cx } from '@/components/ui/cx';

export function StageList({ view, elapsed }: { view: TraceView; elapsed: number }) {
  return (
    <section>
      <h4>Stages</h4>
      <ul>
        {view.stages.map((stage) => (
          <li key={stage.id}>
            <Row elapsed={elapsed} stage={stage} view={view} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Row({ view, stage, elapsed }: { view: TraceView; stage: TraceStage; elapsed: number }) {
  const todo = stage.state === 'todo' && stage.id !== view.current;
  const word = todo ? 'todo' : stateOf(view, stage);
  return (
    <button
      className={cx('prow', `st-${word}`)}
      disabled={todo}
      onClick={() => showStage({ runId: view.runId, stage: stage.id })}
      type="button"
    >
      <Mark state={word} />
      <span className="grow">
        {STAGES[stage.id].name}
        {stage.tries > 1 && ` (try ${stage.tries})`}
        <span className="sr-only">, {word}</span>
      </span>
      {!todo && <span className="time">{mmss(secondsOf(view, stage, elapsed))}</span>}
    </button>
  );
}
