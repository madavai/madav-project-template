---
name: full-walk
description: Run the project's one full check of everything and deal with what it finds. Use once before a direct session closes, or once when a section or round closes. Never for a single change.
---

# The full walk

1. Run the full walk `CLAUDE.md` names under "Commands", on the built result and on the published link if there is one. One that takes long runs on GitHub (the skill `check-step`, last part).
2. Fix what it finds, each fix checked with the skill `check-step`. In a coordinated build, report the findings to the coordinator.
3. **Tidy the rules**, when a round closes: read `AGENTS.md`, `CLAUDE.md`, `.claude/` and the status files as one, and look for
   - two sentences that say opposite things;
   - a rule that no longer holds, or names a file that is not there;
   - a line nobody needs: Claude sees it in the code, or a check holds it already.
   Give the owner one short list, each with what you would do. Change nothing in the rules before his yes, then in one pull request.
4. Say what was run, its counts, what was fixed and what is left.
