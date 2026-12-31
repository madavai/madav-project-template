---
name: full-walk
description: Run the project's one full check of everything and deal with what it finds. Use before a direct session closes, and when a stage or round closes: it closes only when the walk passes. Never for a single change.
---

# The full walk

1. Run the full walk `CLAUDE.md` names under "Commands", on the built result and on the published link if there is one. One that takes long runs on GitHub (the skill `check-step`, last part).
   It names none yet: ask the owner what it should be, before the first stage closes.
2. Fix what it finds, each fix checked with the skill `check-step`. In a coordinated build, report the findings to the coordinator.
   **It passes** when it ran to its end and nothing is red but what the owner has accepted by name before, in a decision or on a list a decision names. He may accept one that is found now the same way: it counts from the next walk. A red one is never explained away: not because it is old, unsteady or no fault of the product, and not because nothing was changed.
   Until it passes, the stage or round stays open and the next stage does not begin. Tell the owner what is red, mend it, and run the whole walk again.
3. **Tidy the rules**, when a round closes: read `AGENTS.md`, `CLAUDE.md`, `.claude/` and the status files as one, and look for
   - two sentences that say opposite things;
   - a rule that no longer holds, or names a file that is not there;
   - a line nobody needs: Claude sees it in the code, or a check holds it already.
   Give the owner one short list, each with what you would do. Change nothing in the rules before his yes, then in one pull request.
4. Say what was run, its counts, what was fixed and what is left.
