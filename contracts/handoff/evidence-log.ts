/** The port that keeps a run's evidence. `addOnce` stores a whole batch, or nothing, once per key. */
import type { EvidenceKind, EvidenceMap } from './evidence.ts';

export type NewRecord = { [K in EvidenceKind]: { kind: K; body: EvidenceMap[K] } }[EvidenceKind];

export interface EvidenceLog {
  add<K extends EvidenceKind>(kind: K, body: EvidenceMap[K]): Promise<void>;
  /** False when a record of this run already holds `batchId = key`; then nothing is stored. */
  addOnce(key: string, records: NewRecord[]): Promise<boolean>;
  all<K extends EvidenceKind>(kind: K): Promise<EvidenceMap[K][]>;
  latest<K extends EvidenceKind>(kind: K): Promise<EvidenceMap[K] | null>;
}
