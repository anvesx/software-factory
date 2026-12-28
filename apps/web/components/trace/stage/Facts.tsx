/** A collapsible list of plain-text facts. Values are never interpreted. */
import type { Fact } from '#contracts/api/trace.ts';
import { Icon } from '@/components/ui/Icon';

export function Facts({ facts, title }: { facts: Fact[]; title: string }) {
  const rows = factRows(facts);
  return (
    <details className="block" open>
      <summary>
        <Icon name="right" size="sm" />
        <span>{title}</span>
        <em>{rows.length}</em>
      </summary>
      <ul style={{ overflowWrap: 'anywhere' }}>
        {rows.length === 0 && <li>Nothing recorded</li>}
        {rows.map((row) => (
          <li dir="auto" key={row.key}>
            <b>{row.label}:</b> {row.value}
          </li>
        ))}
      </ul>
    </details>
  );
}

export function factRows(facts: Fact[]) {
  return facts.flatMap(({ label, values, cut }) =>
    values.map((value, index) => ({
      key: `${label}-${index}`,
      label,
      value: cut && index === values.length - 1 ? `${value} (shortened)` : value,
    })),
  );
}
