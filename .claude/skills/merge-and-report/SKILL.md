---
name: merge-and-report
description: Deliver a checked build. Push the branch, open the pull request, merge it by the rule of your role, and report what was completed. Use when a build has passed its checks.
---

# Merge and report

1. If the change makes `README.md` untrue (what the project is, how to try it, where things are), bring it up to date first.
   Then commit and push your branch, and open a pull request into `main`. Its title begins with the step it builds: "Step 12: Dark mode".
2. Merge by your role (`AGENTS.md`):
   - **Direct session**: when the owner says the build is good, and every check of the pull request has ended green on the very commit that is merged.
   - **Coordinator**: once the review has passed (the `reviewer` role, or yourself where `CLAUDE.md` says so) and the pull request's checks are green on the very commit that is merged, without waiting for the owner. A builder's word that they are green is not enough: look. First check that no open pull request of another session touches the same files, and remove scratch files nothing reads.
   - **Worker**: never. Mark the pull request ready and report to the coordinator.
   **Going live is not merging.** What real users will see waits for the owner's yes, each time, for every role: say what goes live and whether it can be taken back.
   Where a merge itself goes live (`CLAUDE.md`, "Going live"), the merge waits for that yes. The link where he tries the app himself does not.
   Two settings of `CLAUDE.md` are asked here, once, and written down. "The link where the owner tries the app" says "(nothing to try yet)": ask where he wants to try it, when there is a first build to try. "Going live" says "nothing yet": ask how it reaches real users, before the first time.
3. After a merge:
   - **Direct session**: the complete list of what was completed, in plain words, then next steps as a selectable prompt.
   - **Coordinator**: update the link where he tries the app, the status file and the status report, then one short summary to the owner: what to try and where, and a picture of a new screen. The papers go to `main` in one pull request for each merge, with the briefs of the steps that start next (the skill `status-report`).
   Every report names each step by its number and its title, "step 12, Dark mode", and says which one comes next (`node tools/plan.mjs --next`).
4. **The step** it built (`docs/plan/`):
   - somebody who did not build it has tried every line of "Good looks like" and "Ifs and buts", and what was seen stands under "Tried": the step is Done;
   - one line that does not hold: the step stays Building;
   - then the status report and its link, by the skill `status-report`: `node tools/report.mjs` makes his page anew.
5. **Approved is the owner's word alone.** Do not stop for it at each step: build on. When a round closes (`CLAUDE.md` says how long one is), on a full walk that passes (the skill `full-walk`), give him one list of the steps that are Done, each with where to try it,
   and ask once: all approved, or the numbers that are not. Those go back to Building with his words, stand under "Running" again, and get a new worker (the skill `write-brief`).
   Start the next steps of the stage at once. Never wait for the answer.
6. **The finish.** When every line of "It is finished when" in `docs/blueprint.md` holds, tried by somebody who did not build it, the build stops: start no new step, also when steps are left. It is finished only on a full walk that passes.
   Show the owner each line with where to try it, and the steps that are left. Then ask once, as a selectable prompt:
   - **It is finished** (recommended when nothing is broken): nothing more is built.
   - **A next version**: its blueprint comes first (the skill `make-blueprint`).
   - **Something is missing**: he says what, and it becomes a step of this version.
