---
name: handoff
description: Hand a build over to a new coordinator or a new session, on any Claude account, so that it can take over from the repository alone. Use at 70% of the context window, when the owner asks for a handover, or before the owner changes account.
---

# Hand over

A coordinator does all of this by itself. The owner is told, not asked.

1. Stop at a clean point: nothing of your own half done, and every finished step merged. Start no new step. Workers that are running carry on.
2. Rewrite your own build's status file, never another's, so that it holds only what is in force: which build it is, who coordinates, what is merged, what is running (session, branch, pull request), what waits for the owner, and the questions waiting for their step.
3. Move what the status no longer needs, word for word, into `docs/history/handover-<build>-<date>.md`, and name that file in the status.
4. Commit, push and merge it, so that it is on `main`. Nothing the next session needs may exist only in this conversation.
5. **Start the new coordinator yourself**, with the tool that starts a session (`create_session`), on this repository, from `main`, with the model `CLAUDE.md` names for a coordinator.
   Its first message: "Take over as coordinator of <build>. Its status file is <path>: read it and the other builds' status files, check what is true now, and report to session <your id> where things stand. Start and merge nothing until that session answers that it has stopped."
6. **Check that it has taken over**: its report names the running workers, the open pull requests and the next step, and they are right. If no report comes, look in on it before doing anything else.
7. **Pass the build on, in this order**: tell each running worker the new coordinator's session id, and that it reports there from now on. Cancel your own reminders. Then answer the new coordinator that you have stopped.
   From that moment you start nothing, merge nothing and write nothing. Never two coordinators at work on one build. The new one writes its own session into the status file.
8. Tell the owner in one short message: who has taken over, its link, and where things stand. No question.

## When you cannot start it yourself

Do steps 1 to 4, then give the owner the one line to paste into a new session, "Take over as coordinator of <build>.", say why, and stay on for questions until it reports. This is so when:

- **The build moves to another Claude account.** A session cannot start one there.
- **The chain is nearly used up.** Sessions started by sessions are counted, and `get_session` shows your depth and the limit. If your depth is less than two below the limit, the new coordinator could start no workers. A session the owner starts begins the count again.
- **The tool is missing, or starting the session fails twice.**
