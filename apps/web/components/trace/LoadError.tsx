/** A failed read, with a way to try again. */
export function LoadError({ text, retry }: { text: string; retry: () => void }) {
  return (
    <div className="error-note" role="alert">
      {text}{' '}
      <button className="btn ghost sm" onClick={retry} type="button">
        Retry
      </button>
    </div>
  );
}
