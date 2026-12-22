@AGENTS.md

# (project name)

> Not set up yet. Before anything else, run the skill `start-project`. It fills this file in and removes this note.
> In the template repository itself (`madav-project-template`), do not set it up: its project files stay blank. The rulebook and the procedures are changed here, on the owner's word.

What the product is: `docs/product.md`.

## This project's settings

- Status file: `docs/status.md`
- Project type: (not set)
- Who reviews a pull request: the `reviewer` role
- Workers at once: 2
- A worker's model: the coordinator chooses; the simpler model for a mechanical step.
- The one link the owner looks at: (not set)

## Commands

- Targeted checks for one change: (not set)
- The full walk: (not set)
- Build: (not set)
- Publish: (not set)
- The shape check: `node tools/check-shape.mjs`
- Set-up: `node tools/setup.mjs` (runs by itself when a session starts)
- The gate: `node tools/gate.mjs` (runs by itself when a session is about to finish)

## Where things are

(not set)

## Project rules

(none yet)

## Instruction files

- Add a line to this file only when the same mistake happened twice. Never what can be read from the code.
- A rule for one part of the project goes in `.claude/rules/<subject>.md`, with `paths:` naming the files it is for.
- Name a rule file by its subject, never by the step that built it. One short line a rule.
- The sizes are held by the shape check. A file that grows past its budget is split, not squeezed into longer lines.
- When compacting, keep the list of changed files and the commands of the checks.
