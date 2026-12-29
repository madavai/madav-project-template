---
name: write-brief
description: Write the brief for one step of a build, so that a worker needs nothing else. Use when a coordinator is about to start a worker on a step.
---

# Write a step's brief

**Which step**: `node tools/plan.mjs --next` says whose turn it is. Never choose another.
One file a step, with the name of its file in the plan: `docs/briefs/012-dark-mode.md`, pushed to `main` before its worker starts.
Cut the step small: no worker session runs long, and every step has something to look at.

The brief says, in this order:

First line: "Step 12: Dark mode". Then which build the step belongs to, and its status file.

1. **Why**: the step it builds, by its number (`docs/plan/`), and it is Ready. A few small steps may go together: the start then says "steps 12 and 13", and the branch carries the first. The worker reads that step and "What is always true" in `docs/blueprint.md`, and no other step. It builds from the top of a step alone, never from "How we got there".
2. **What the owner will see**: where to look and what is new, point by point.
3. **What to build**: the files and the parts, by name, where the skill `add-feature` said the feature lands. In a big project also the one page of `docs/reference/` it needs, and the page it keeps true.
4. **What not to do, and who else is in these files**: the parts to leave alone, and other sessions' open work on the same files.
5. **The checks**: the quick checks to run, by name, and no more. A long one is named as GitHub's (the skill `check-step`, last part).
6. **The report**: what the worker sends back.
7. **The model**: which model and effort its worker runs on, by "A worker's model" in `CLAUDE.md`, and why when it is more than the least.

Its worker is always a new session, never one that already built a step, and works on the branch `claude/step-<number>-<name>`, as `claude/step-12-dark-mode`, which the start names. Its pull request is titled "Step 12: Dark mode".
A step that was merged and goes back to be mended gets a new worker and a new branch, with the same number: `claude/step-12-dark-mode-2`, then `-3`.
A worker's commits on another branch, or after its step is merged, are refused (`tools/one-step.mjs`).
Start its session with the tag `worker` (a reviewer's with `reviewer`): a start that names no role is refused.
The start names the brief's `model` and `effort`: a worker's start without them, or with less than `CLAUDE.md` allows, is refused.
Before the brief is final, ask the owner its open choices as selectable prompts.
The start names the step, as "step 12": a worker with no step, or with one that is not Ready, is refused, and so is a step whose turn has not come. The step becomes Building.
Once a step is merged and nothing reads its brief any more, delete the brief. It stays in git history.
