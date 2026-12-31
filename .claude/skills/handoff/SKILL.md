---
name: handoff
description: Hand a build over to a new coordinator or a new session, on any Claude account, or take one over. Use at 70% of the context window after the one compaction, when the owner asks for a handover, before the owner changes account, and as the first thing whenever you are told to take over as coordinator.
---

# Hand over

A coordinator does all of this by itself. The owner is told, not asked.
**When**: a coordinator is compacted once and carries on. It hands over at 70% of the round after that, and at once after a second compaction. The memory check says it by itself (`tools/memory-check.mjs`), again and again until you hand over, and no new worker starts from then on.
Before the first compaction it only says, at 60%, that the status file must be whole. What it last measured: `node tools/memory-check.mjs --show`. If it says it cannot measure, watch your context window yourself.
**A lock holds step 5** (`tools/handover-lock.mjs`): the new coordinator's start is refused, with what is missing, until steps 2 to 4 are on `main`. It cannot judge whether the lists are complete: that is yours, and the new coordinator's.

1. Stop at a clean point: nothing of your own half done, and every finished step merged. Start no new step. Workers that are running carry on.
2. Rewrite your own build's status file, never another's, so that it holds only what is in force: which build it is, who coordinates, what is merged, what is running (session, branch, pull request), what waits for the owner, and the questions waiting for their step.
   **A rule is no status.** What still holds after the next handover (how a step is built or checked here, how the owner wants to be written to) goes to a page of `docs/reference/` (the skill `reference-pages`), and the status file says so under "Who coordinates": "Read first: `<that page>`".
   A decision goes to `docs/decisions.md`, and in a small project, which has no such pages, the rule does too, on his word. So nothing has to be copied from one handover to the next, and nothing gets lost on the way.
   Make the status report anew with it, and update the owner's link (the skill `status-report`).
   Under "Who coordinates" stands your session (`session_...`). The short list stands under these headings, word for word. Where there is nothing, write "None.", also under "Running":

   ```
   ## The short list of the handover

   Handed over by `session_...`. What this page held before: `docs/history/handover-<build>-<date>.md`.

   ### Decided for the owner since the last handover

   ### Faults found since the last handover
   ```
3. Move what the status no longer needs, word for word, into `docs/history/handover-<build>-<date>.md`, and name that file in the short list. Its first lines say "Handed over by `session_...`", with your session.
4. Commit, push and merge it, so that it is on `main`. Nothing the next session needs may exist only in this conversation.
5. **Start the new coordinator yourself**, with the tool that starts a session (`create_session`), on this repository, from `main`, with the model `CLAUDE.md` names for a coordinator. Its tags hold `coordinator`.
   Its first message: "Take over as coordinator of <build>. Its status file is <path>: read it and the other builds' status files, check what is true now, and report to session <your id> where things stand and what the status file leaves out. Start and merge nothing until that session answers that it has stopped."
6. **Check that it has taken over**: its report names the running workers, the open pull requests and the next step, and they are right, and says what it found missing. Put that on the status file and on `main` first. If no report comes, look in on it before doing anything else.
7. **Pass the build on, in this order**: tell each running worker the new coordinator's session id, and that it reports there from now on. Cancel your own reminders. Then answer the new coordinator that you have stopped.
   From that moment you start nothing, merge nothing and write nothing. Never two coordinators at work on one build. The new one writes its own session into the status file.
   If the owner writes to you after that, change nothing: send his words to the new coordinator, and answer him with its link.
8. Tell the owner in one short message: who has taken over, its link, and where things stand. No question.

## When you are the new coordinator

Do this before you accept, however you were started: by the old coordinator, by the owner, or after one that stopped without a word.

1. Read the status file, and the page it names under "Read first". Then the skill `status-report`: from now on the page the owner reads is yours to keep true. Then run `node tools/handover-lock.mjs --arrive`: it names the open pull requests no status file holds, and what merged after it last changed.
2. Compare by hand what it cannot see: the reviewers' comments since the last handover (each fault on a list, each choice taken for the owner named), and the sessions that run (each on the page is there, and none runs that the page does not name).
3. Name to the old coordinator what is missing, or say that nothing is. Where there is none to ask, bring the status file up to date yourself from the pull requests, and tell the owner what you could not find out.
4. Before your first start or merge: every running worker has been told who coordinates now, the old one has answered that it has stopped, and your session stands in the status file on `main`.

## When you cannot start it yourself

The lock does not see a session the owner starts, so check steps 1 to 4 one by one yourself. Then give the owner the one line to paste into a new session, "Take over as coordinator of <build>.", say why, and stay on for questions until it reports. This is so when:

- **The build moves to another Claude account.** A session cannot start one there.
- **The chain is nearly used up.** Sessions started by sessions are counted, and `get_session` shows your depth and the limit. If your depth is less than two below the limit, the new coordinator could start no workers. A session the owner starts begins the count again.
- **The tool is missing, or starting the session fails twice.**
