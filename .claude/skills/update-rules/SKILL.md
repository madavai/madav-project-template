---
name: update-rules
description: Bring this project's rulebook (AGENTS.md) up to date with the Madav project template, and add any template procedure the project does not have yet. Use when the owner says "update the rules", or after the rulebook was changed in the template.
---

# Update the rules from the template

The rulebook is changed in one place only: the template repository `madavai/madav-project-template`.
A project never edits `AGENTS.md` by hand. It takes the template's copy in with this procedure.

1. If this repository is the template itself, stop and say so.
2. Get the template's `main`. If this session cannot reach that repository, say so and stop. Never rebuild the rulebook from memory.
3. If `CLAUDE.md` does not start with the line `@AGENTS.md`, this project has not taken the rulebook in yet. Say so and stop: the first time needs a brief of its own, because the project's old working rules have to move out.
4. Compare `AGENTS.md` with the template's. If they are the same, say the rulebook is up to date. If not, tell the owner in a few plain lines what changes (rules added, removed, reworded), then replace the file with the template's, word for word.
5. Add each file under the template's `.claude/`, `tools/` and `.github/workflows/` that this project does not have: a skill, a role, the reminder after a compaction, a check. A file the project already has stays as it is, even where it differs, because the project may have made it its own. List the ones that differ.
6. Never touch `CLAUDE.md`, `docs/`, the project's own rules or its code.
7. Run the project's targeted checks (the skill `check-step`). If a check fails, stop and report it.
8. Commit on a branch of your own and deliver by your role (the skill `merge-and-report`).
9. Report: what changed in the rulebook, which files were added, and which differ from the template and were left.
