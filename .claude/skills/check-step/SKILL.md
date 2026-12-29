---
name: check-step
description: Check one change or one step with the targeted checks of the part touched, then show the evidence. Use after every change, before a commit and before saying a build is ready. Never the full walk for one change.
---

# Check a step

1. Run the shape check: `node tools/check-shape.mjs`.
2. Run the targeted checks `CLAUDE.md` names under "Commands", for the part you touched only.
3. If a screen changed, look at it: a screenshot in light, in dark and at phone width.
4. Fix what fails and run the same checks again. A check that already failed on `main` before your change is reported, never hidden.
   **An older check is red, and you think it is behind the work? You do not decide that.** Never change what it expects, remove it, skip it or loosen it. Leave it red.
   Name it in the pull request under "Older checks that are red": the check, what it expects, what the work does now, and why you think so. Then:
   - **the reviewer** decides, or the owner where no reviewer looks (ask him in plain words, what a person would see, never in code);
   - **the check is behind**: the one who decided writes a comment in the pull request, one line a check: `Check behind: <path>: <the reason>`. Only then is the check changed, and only as decided;
   - **the work is wrong**: the work is mended. The check stays as it is.
   `node tools/old-checks.mjs` says which older checks your work has changed. GitHub holds the pull request until each one is decided. Never write that comment for work you built yourself; where the owner decided, it says so with his words.
   **Three tries at the same fault without success: stop.** Push what you have and report what fails, what you tried and what you think the cause is: a worker to its coordinator, any other session to the owner.
   The coordinator does not send the same task out again as it was: it changes the brief, or asks the owner.
5. Show the evidence: the commands run, their counts, the screenshots, and the commit they ran on. Say what was red on the way and what you did about it.
   "Green", "ready" and "clean" are said only of what ran to its end on that commit. What did not run is named as not checked.

If `CLAUDE.md` names no targeted check, say so and ask the coordinator or the owner. Never mark a step done without a check.
The gate (`tools/gate.mjs`) runs the fast checks again when you finish. Never go around it.

## A check that takes longer than about ten minutes

It runs on GitHub, split over several machines side by side. Sessions run the quick checks of what they changed. Until it has moved there, or when GitHub cannot run it, a session still runs it: no check is ever left out.

- **Moving it there** is a step of its own, as soon as a check has grown that long: a workflow beside `.github/workflows/checks.yml`, for every pull request. The full walk goes the same way, but the session that needs it starts it, when `AGENTS.md` asks for it.
  One last job always runs (`if: always()`) and adds the parts up. It is red when a check failed, was skipped, or did not run exactly once, counted against all the checks there were before the move and every one added since. The reviewer compares the two counts.
  Then ask the owner to require that last job on `main`, beside `checks` (never the full walk's: it does not run for a pull request, and every merge would wait for it), and say where: the repository's Settings, then Branches. Until he has, a red one does not stop a merge by itself.
- **The worker** marks its pull request ready when its quick checks pass, and says what still runs on GitHub. When something turns red there, it may run that one check in its session. An older check stays as it is, by point 4 above.
- **The reviewer** is started at once, without waiting for GitHub, and says in its report whether the long checks have ended. One that turns red later goes back to it.
- **Nothing merges** before the review has passed and every check on GitHub has ended green, both on the newest commit.
- **A private repository** has a number of free minutes a month. After them it costs money, or the checks stop: tell the owner what a check would use before you move it, and when the minutes run low. Never propose to make a repository public for this.
