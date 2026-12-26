/** A run that cannot go on: its questions, and one box for the answer. */
import type { RunDetail } from '#contracts/api/console.ts';
import { type AppState, esc } from '../view.ts';
import { gateCard } from './gate-card.ts';

function answerBox(run: RunDetail): string {
  return (
    '<label class="lab" for="answer">Your answer</label>' +
    '<textarea class="note" id="answer"></textarea>' +
    '<div class="acts"><button type="button" class="btn pri" data-do="answer"' +
    ` data-run="${esc(run.id)}" data-text="answer">Send answer</button></div>`
  );
}

export function questionsGate(state: AppState, run: RunDetail): string {
  const questions = run.questions.map((text) => `<li>${esc(text)}</li>`).join('');
  const box = state.allowed.includes('answer') ? answerBox(run) : '';
  return gateCard('questions', run.title, `<ol class="steps">${questions}</ol>${box}`);
}
