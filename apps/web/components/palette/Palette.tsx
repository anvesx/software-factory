/** The command palette (Cmd/Ctrl-K). Enter runs the first match. */
'use client';
import type { FormEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import { useDismiss } from '@/components/ui/useDismiss';
import type { Command } from './useCommands';
import { useCommands } from './useCommands';

export function Palette({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('');
  const form = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const { commands, status, run } = useCommands(query, onClose);
  useDismiss(form, true, onClose);
  useEffect(() => input.current?.focus(), []);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (commands[0]) void run(commands[0]);
  };
  return (
    <div className="overlay">
      <form ref={form} className="palette" role="dialog" aria-label="Commands" onSubmit={submit}>
        <input
          ref={input}
          placeholder="Type a command or a thread"
          aria-label="Command"
          maxLength={100}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {status && <p className="empty">{status}</p>}
        <Results commands={commands} run={run} />
      </form>
    </div>
  );
}

type Results = { commands: Command[]; run: (command: Command) => Promise<void> };

function Results({ commands, run }: Results) {
  return (
    <ul className="scroll">
      {commands.map((command) => (
        <li key={command.id}>
          <button type="button" onClick={() => void run(command)}>
            {command.label}
          </button>
        </li>
      ))}
    </ul>
  );
}
