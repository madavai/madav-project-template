---
name: write-brief
description: Write the brief for one step of a build, so that a worker needs nothing else. Use when a coordinator is about to start a worker on a step.
---

# Write a step's brief

One file a step: `docs/briefs/<step>.md`, pushed to `main` before its worker starts.
Cut the step small: no worker session runs long, and every step has something to look at.

The brief says, in this order:

First line: which build the step belongs to, and its status file.

1. **Why**: the observation numbers it builds, and the owner's words that matter.
2. **What the owner will see**: where to look and what is new, point by point.
3. **What to build**: the files and the parts, by name, where the skill `add-feature` said the feature lands.
4. **What not to do, and who else is in these files**: the parts to leave alone, and other sessions' open work on the same files.
5. **The checks**: the targeted checks to run.
6. **The report**: what the worker sends back.

Start its session with the tag `worker` (a reviewer's with `reviewer`): a start that names no role is refused.
Before the brief is final, ask the owner its open choices as selectable prompts.
Once a step is merged and nothing reads its brief any more, delete the brief. It stays in git history.
