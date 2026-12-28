/** A coloured dot for a run's status, with the word for screen readers. */
export function StatusDot({ status }: { status: string | undefined }) {
  return (
    <i className={`dot s-${status ?? 'none'}`} title={status}>
      <span className="sr-only">{status}</span>
    </i>
  );
}
