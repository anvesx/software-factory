/** One agent made of two: ADK answers the read tasks, Antigravity does the edit tasks. */
import type { Agent } from '#contracts/ports/work/agent.ts';

export function geminiAgent({ reader, editor }: { reader: Agent; editor: Agent }): Agent {
  return { ask: (task) => (task.mode === 'edit' ? editor.ask(task) : reader.ask(task)) };
}
