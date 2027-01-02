---
name: update-rules
description: Bring this project's rulebook (AGENTS.md) up to date with the Madav project template, and bring its procedures, roles and checks up to date too. Use when the owner says "update the rules", or after the rulebook was changed in the template.
---

# Update the rules from the template

The rulebook is changed in one place only: the template repository `madavai/madav-project-template`.
A project never edits `AGENTS.md` by hand. It takes the template's copy in with this procedure.

1. If this repository is the template itself, stop and say so.
2. Get the template's `main` as a copy with its whole history, never by adding it to this session (the skill `another-repository`). If this session cannot reach that repository, say so and stop. Never rebuild the rulebook from memory.
3. If `CLAUDE.md` does not start with the line `@AGENTS.md`, this project has not taken the rulebook in yet. Say so and stop: the first time needs a brief of its own, because the project's old working rules have to move out.
4. Compare `AGENTS.md` with the template's. If they are the same, say the rulebook is up to date. If not, tell the owner in a few plain lines what changes (rules added, removed, reworded), then replace the file with the template's, word for word.
5. Go through each file under the template's `.claude/`, `tools/` and `.github/workflows/`, with the template's whole history at hand (a full clone, not a shallow one).
   Leave out `tools/starters/`, `tools/start.mjs`, `tools/start.test.mjs` and `tools/onboarding-kit.test.mjs`: they are for a project's first day only.
   The skill `reference-pages` is for a project of the type "product of several parts" alone. One that has pages of details in a place of its own keeps them there.
   - **The project does not have it**: add it.
   - **The project has it and never changed it** (its copy is the same as an earlier version in the template's history: compare `git hash-object <file>` with that file's versions there): replace it with the template's.
   - **The project changed it** (`tools/gate.mjs` and `tools/setup.mjs` always hold the project's own steps): keep the project's lines and bring in only what the template changed since. Where the two say opposite things, ask the owner.
6. In `CLAUDE.md`, add only a setting the template has and the project lacks, with the template's value. The owner's first name is taken from the project's old rulebook, where it stood before; if it stood nowhere, ask him once.
   Never touch the rest of it, `docs/`, the project's own rules or its code.
   The status file gets "The report's link" and "In one line" from the template's, where it lacks them. With `docs/plan/`, make his page anew and give the owner its link (the skill `status-report`).
   A project with a list of its own needs a script for it first: propose that as a step.
   **Older names**: `docs/product.md` is now `docs/blueprint.md`, `docs/requirements/` is `docs/plan/`, and the list `docs/requirements.md` is gone, because the owner's page shows it. Where the project has them:
   - move them with `git mv`, so that nothing is lost, and delete the list and the old `tools/cards.mjs` with its test;
   - lay `docs/blueprint.md` out as the template's, chapter by chapter, with the project's own words under its headings ("This version is finished when" is "It is finished when", "What it will not do" is "Not in this version", "Always" is "What is always true");
   - in `CLAUDE.md`, "The one link the owner looks at" is now "The link where the owner tries the app";
   - in each step "- Group: The shop" becomes "- Stage: 1. The shop", numbered in the order they are built (ask the owner, once), and a brief takes the name of its step;
   - bring the settings in `CLAUDE.md` in step, on the owner's yes. No worker is running while this is done.
   Then search the status file and the project's own rules for older words that say the opposite of the rulebook, and correct them in the same pull request.
7. Run the project's targeted checks (the skill `check-step`). If a check fails, stop and report it.
   The template's newer checks take the place of older ones, on the owner's word. So the pull request gets this comment, naming what was replaced: `Check behind: tools/: the owner said "Update the rules" on <date>`, and the same for `.github/workflows/` when it changed.
   A test of the project's own product is never covered by that.
8. Commit on a branch of your own and deliver by your role (the skill `merge-and-report`).
9. Report: what changed in the rulebook, which files were added or replaced, and which are the project's own and how they were brought in step.
