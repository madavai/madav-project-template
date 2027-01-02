---
name: adopt-template
description: Bring an existing project under the Madav project template for the first time. Use when the owner says to adopt the template in a project that was not made from it. Nothing of the product changes.
---

# An existing project takes the template in

For a project made from the template, use `start-project`. For one that already has the rulebook, use `update-rules`.
If this repository is the template itself, stop and say so.

1. **Start at a clean point**: the work in hand is merged or pushed. Work on a branch of your own, as one pull request. Nothing of the product changes, and no file of the project is moved.
2. **Get `main` of `madavai/madav-project-template`**, as a copy, never by adding it to this session (the skill `another-repository`). If this session cannot reach it, say so and stop. Never rebuild it from memory.
3. **Bring in what the project lacks**: `AGENTS.md`, `.claude/skills/`, `.claude/agents/`, `.claude/rules/house-theme.md`, `.claude/after-compact.md`, `tools/` and `.github/workflows/checks.yml`.
   Leave out `tools/starters/`, `tools/start.mjs`, `tools/start.test.mjs` and `tools/onboarding-kit.test.mjs`: they are for a new project only.
   Bring the skill `reference-pages` only to a product of several parts. Details it already has stay where they are, and "Where things are" names the place.
   A file the project already has under the same name stays. List those that differ, and ask the owner once which to keep.
4. **Join the settings**: add the template's deny rules, ask rules and hooks to the project's `.claude/settings.json`, and its lines to `.gitignore` and `.gitattributes`. Remove nothing the project has.
5. **`CLAUDE.md`**: the line `@AGENTS.md` first, then the template's parts "This project's settings", "Commands", "Where things are" and "Instruction files", filled in from the project as it is today. The layout names the folders that exist.
6. **The old working rules**: a rule the rulebook now covers is taken out of the project's instruction files and kept, word for word, in `docs/history/`. Where a rule of the project says something else than the rulebook, never choose: ask the owner, as a selectable prompt.
7. **The checks**: the project's own fast checks go into `CHECKS` in `tools/gate.mjs`, its installs into `STEPS` in `tools/setup.mjs`. `README.md` gets its three parts; what it already says stays.
   **Its requirements stay where they are.** A project that has a list of its own keeps it: never a second list beside it. Leave `docs/plan/` out, and say in the settings where its list is. Bringing it into `docs/plan/` is the owner's to decide, and a step of its own.
   The owner's page keeps its form there too, made from the project's own list by a script of its own (the skill `status-report`, last part): propose it as the next step.
   **Its decisions too**: a list or a folder of decisions it already has goes on, and the setting "Decisions" names it.
8. **A project with a screen** takes the Madav House Theme in (the skill `update-theme`).
9. **The known debts**: run `node tools/check-shape.mjs`. Mend what is quick and safe. What is left is what the project owes: `node tools/check-shape.mjs --record-debts` writes it into `tools/shape-debts.json`. Tell the owner the list.
   Add this line under "Instruction files" in `CLAUDE.md`: "`tools/shape-debts.json` lists what this project still owes. It may only shrink."
   Never record debts again to hide a new problem. An entry is only removed, or replaced by a smaller one.
10. **Finish**: `node tools/gate.mjs --ci` passes. Deliver by your role (the skill `merge-and-report`), and ask the owner once to protect `main`.
11. **Report**: what was brought in, which files differed and stayed, which rules clashed and what the owner chose, and the debts.
