/** The thread title, selected on open so typing replaces it. */
'use client';
import { useEffect, useRef } from 'react';

type FieldProps = { title: string; setTitle: (title: string) => void; refused: string };

export function TitleField({ title, setTitle, refused }: FieldProps) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.select(), []);
  return (
    <div className="item">
      <div className="field txt">
        <label htmlFor="thread-title">Title</label>
        <input
          id="thread-title"
          ref={input}
          className="input"
          maxLength={120}
          required
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        {refused && (
          <p className="hint" role="alert">
            {refused}
          </p>
        )}
      </div>
    </div>
  );
}
