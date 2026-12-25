---
name: check-step
description: Check one change or one step with the targeted checks of the part touched, then show the evidence. Use after every change, before a commit and before saying a build is ready. Never the full walk for one change.
---

# Check a step

1. Run the shape check: `node tools/check-shape.mjs`.
2. Run the targeted checks `CLAUDE.md` names under "Commands", for the part you touched only.
3. If a screen changed, look at it: a screenshot in light, in dark and at phone width.
4. Fix what fails and run the same checks again. A check that already failed on `main` before your change is reported, never hidden.
   **Three tries at the same fault without success: stop.** Push what you have and report what fails, what you tried and what you think the cause is: a worker to its coordinator, any other session to the owner.
   The coordinator does not send the same task out again as it was: it changes the brief, or asks the owner.
5. Show the evidence: the commands run, their counts, the screenshots.

If `CLAUDE.md` names no targeted check, say so and ask the coordinator or the owner. Never mark a step done without a check.
The gate (`tools/gate.mjs`) runs the fast checks again when you finish. Never go around it.
