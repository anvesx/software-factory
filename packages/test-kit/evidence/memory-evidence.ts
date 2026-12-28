/** The evidence log kept in memory. */
import type {
  EvidenceKind,
  EvidenceLog,
  EvidenceMap,
  NewRecord,
} from '#contracts/handoff/evidence.ts';

export class MemoryEvidence implements EvidenceLog {
  readonly records: { kind: EvidenceKind; body: unknown }[] = [];

  async latest<K extends EvidenceKind>(kind: K): Promise<EvidenceMap[K] | null> {
    return (await this.all(kind)).at(-1) ?? null;
  }

  async all<K extends EvidenceKind>(kind: K): Promise<EvidenceMap[K][]> {
    return this.records.filter((r) => r.kind === kind).map((r) => r.body as EvidenceMap[K]);
  }

  async add<K extends EvidenceKind>(kind: K, body: EvidenceMap[K]): Promise<void> {
    this.records.push({ kind, body: structuredClone(body) });
  }

  async addOnce(key: string, records: NewRecord[]): Promise<boolean> {
    const stored = this.records.some((r) => (r.body as { batchId?: string })?.batchId === key);
    if (stored) return false;
    this.records.push(...structuredClone(records));
    return true;
  }
}
