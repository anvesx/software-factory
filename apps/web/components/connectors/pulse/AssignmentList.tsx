/** Assigned cards with the outcome of each; 50 first, then "Show more". Titles are text only. */
'use client';
import { useState } from 'react';
import type { Assignment } from '#contracts/ports/work/assignments.ts';

const page = 50;

function outcomeOf(card: Assignment) {
  if (card.outcome === 'started') return 'Run started';
  if (card.outcome === 'refused') return card.reason ?? 'No reason given';
  if (card.outcome === 'pending') return 'A run starts within a minute';
  return 'It was assigned before you connected, so no run was started';
}

export function AssignmentList({ list }: { list: Assignment[] }) {
  const [shown, setShown] = useState(page);
  const cards = [...list].sort((a, b) => b.at.localeCompare(a.at));
  if (!cards.length) return <p className="empty">No cards assigned.</p>;
  return (
    <>
      <ul className="list">
        {cards.slice(0, shown).map((card) => (
          <li className="card-row" key={card.ticketId}>
            <div className="grow">
              <b>{`${card.ticketId} ${card.title.replace(`${card.ticketId} `, '')}`}</b>
              <p className="hint">{outcomeOf(card)}</p>
            </div>
          </li>
        ))}
      </ul>
      {cards.length > shown && (
        <div className="chips">
          <button type="button" className="btn ghost sm" onClick={() => setShown(shown + page)}>
            Show more
          </button>
        </div>
      )}
    </>
  );
}
