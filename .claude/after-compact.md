# After a compaction: read again before anything else

This session has just been compacted. What stood in the conversation is now a summary: a memory aid, never the record.
Before any other action, do these four things in order.

1. **Read again**: `AGENTS.md` ("Everyone" and your own role), then your build's status file (`docs/status.md`, or `docs/status-<build>.md`), and the page it names under "Read first". A coordinator also reads the other builds' status files. A worker also reads its brief.
2. **Check what is true now**: your branch against `main`, and your open pull requests. A coordinator also checks every session the status names as running.
3. **Where the summary, the documents and what is true differ, what is true wins.** A coordinator brings the status up to date first.
4. **Say in a few lines where things stand**: what is merged, what is running, what waits for the owner. A coordinator makes the status report true first (the skill `status-report`) and says it to the owner; a worker writes it in its own session.

Then carry on where the work stood. A coordinator is compacted once: after the first compaction it carries on and hands over at 70%, after a second it hands over at once (the skill `handoff`).
