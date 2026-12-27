---
name: merge-and-report
description: Deliver a checked build. Push the branch, open the pull request, merge it by the rule of your role, and report what was completed. Use when a build has passed its checks.
---

# Merge and report

1. If the change makes `README.md` untrue (what the project is, how to try it, where things are), bring it up to date first.
   Then commit and push your branch, and open a pull request into `main`.
2. Merge by your role (`AGENTS.md`):
   - **Direct session**: when the owner says the build is good.
   - **Coordinator**: once the review has passed (the `reviewer` role, or yourself where `CLAUDE.md` says so) and the pull request's checks are green on the very commit that is merged, without waiting for the owner. A builder's word that they are green is not enough: look. First check that no open pull request of another session touches the same files, and remove scratch files nothing reads.
   - **Worker**: never. Mark the pull request ready and report to the coordinator.
   **Going live is not merging.** What real users will see waits for the owner's yes, each time, for every role: say what goes live and whether it can be taken back.
   Where a merge itself goes live (`CLAUDE.md`, "Going live"), the merge waits for that yes. The one link he looks at himself does not.
3. After a merge:
   - **Direct session**: the complete list of what was completed, in plain words, then next steps as a selectable prompt.
   - **Coordinator**: update the one link, the status file and the status report, then one short summary to the owner: what to try and where, and a picture of a new screen.
4. **The cards** it built (`docs/requirements/`):
   - somebody who did not build it has tried every line of "Good looks like" and "Ifs and buts", and what was seen stands under "Tried": the card is Done;
   - one line that does not hold: the card stays Building;
   - then the status report and its link, by the skill `status-report`: `node tools/report.mjs` makes the list of cards and the report anew.
5. **Approved is the owner's word alone.** Do not stop for it at each card: build on. When a round closes (`CLAUDE.md` says how long one is), give him one list of the cards that are Done, each with where to try it,
   and ask once: all approved, or the numbers that are not. Those go back to Building with his words.
   Start the next cards at once. Never wait for the answer.
6. **The finish.** When every line of "This version is finished when" in `docs/product.md` holds, tried by somebody who did not build it, the build stops: start no new card, also when cards are left. Have the full walk run once.
   Show the owner each line with where to try it, and the cards that are left. Then ask once, as a selectable prompt:
   - **It is finished** (recommended when nothing is broken): nothing more is built.
   - **A next version**: he says when that one is finished. The old lines move to `docs/history/`, and the new ones take their place.
   - **Something is missing**: he says what, and it becomes a card of this version.
