"""Passes notes from people to the working agent. worker.py uses it."""
import asyncio
import json
import sys
import time
from pathlib import Path

LOOK_EVERY = 0.2
# A note sent this close to the end may have come after the agent's last model request.
TOO_LATE = 2.0


def words(note: dict) -> str:
    return (f"Note from the person running this work: {note['text']}\n"
            "Follow it within the approved plan and the allowed files.")


class Notes:
    def __init__(self, state: str):
        self.inbox = Path(state) / 'notes.jsonl'
        self.read = Path(state) / 'notes-read.txt'
        self.sent: dict[str, float] = {}
        self.told: list[dict] = []
        self.lock = asyncio.Lock()
        self.closed = False

    def waiting(self) -> list[dict]:
        """Every note not sent yet. The last line may still be half written, so it needs its end."""
        if not self.inbox.exists():
            return []
        whole = self.inbox.read_bytes().rpartition(b'\n')[0]
        notes = [json.loads(line) for line in whole.splitlines() if line]
        return [note for note in notes if note['id'] not in self.sent]

    def mark(self, note: dict) -> None:
        if note['id'] not in self.sent:
            with open(self.read, 'a', encoding='utf-8') as file:
                file.write(f"{note['id']}\n")
        self.sent[note['id']] = time.monotonic()

    async def watch(self, ctx) -> None:
        """Runs beside the agent and tells it about each note while it works."""
        while not self.closed:
            async with self.lock:
                try:
                    for note in [] if self.closed else self.waiting():
                        await ctx.send(words(note))
                        self.mark(note)
                        self.told.append(note)
                except Exception as error:  # The note stays waiting, and the next look sends it.
                    print(f'A note was not sent: {error}', file=sys.stderr)
            await asyncio.sleep(LOOK_EVERY)

    async def finish(self, agent, text: str) -> str:
        """Asks once more for each note that came too late, and returns the last answer."""
        async with self.lock:
            now = time.monotonic()
            late = [note for note in self.told if now - self.sent[note['id']] < TOO_LATE]
            while todo := late + self.waiting():
                late = []
                for note in todo:
                    text = await (await agent.chat(words(note))).text()
                    self.mark(note)
            self.closed = True
        return text
