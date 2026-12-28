/** The stage's row: mark, name, state and time left or taken. */
import type { TraceStage, TraceView } from '#contracts/api/trace.ts';
import { Icon } from '@/components/ui/Icon';
import { mmss, secondsOf, stateOf } from '../headline';
import type { Progress } from '../progress';
import { STAGES } from '../stages';
import { Mark } from './Mark';

type Props = {
  view: TraceView;
  stage: TraceStage;
  elapsed: number;
  word: string;
  current: boolean;
  open: boolean;
  toggle: () => void;
  bar: Progress | null;
};

export function StageHead(props: Props) {
  const { view, stage, elapsed, word, current, open, toggle, bar } = props;
  return (
    <button
      aria-current={current ? 'step' : undefined}
      aria-expanded={open}
      className="stage-head"
      onClick={toggle}
      type="button"
    >
      <Mark state={stateOf(view, stage)} />
      <span className="name">{STAGES[stage.id].name}</span>
      <span className="state">
        {word}
        {stage.tries > 1 && `, ${stage.tries} tries`}
      </span>
      <span className="time">{bar?.text ?? mmss(secondsOf(view, stage, elapsed))}</span>
      <Icon name={open ? 'down' : 'right'} size="sm" />
    </button>
  );
}
