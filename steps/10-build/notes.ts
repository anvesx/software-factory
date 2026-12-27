/** Notes people write while the builder works. An agent that cannot take them leaves them waiting. */
import type { EvidenceLog } from '#contracts/handoff/evidence.ts';
import type { LiveNotes, Note, Worker } from '#contracts/ports/work/agent.ts';

/** Returns notes that are neither in the prompt nor already read. */
export function liveNotes(evidence: EvidenceLog, promptIds: string[], worker: Worker): LiveNotes {
  return {
    async waiting() {
      const all = await evidence.all('steer-note');
      const read = await evidence.all('steer-read');
      const readIds = new Set(read.flatMap((r) => r.ids));
      const prompted = new Set(promptIds);
      return all
        .filter((n) => !readIds.has(n.id) && !prompted.has(n.id))
        .map((n): Note => ({ id: n.id, text: n.text }));
    },
    async wereRead(ids: string[]) {
      if (ids.length > 0) await evidence.add('steer-read', { ids, worker });
    },
  };
}
