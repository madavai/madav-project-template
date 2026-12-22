---
name: add-feature
description: Decide where a new feature lands before any code is written. Use at the start of every feature request, before a brief is written or a file is changed.
---

# Where a feature lands

The layout is in `CLAUDE.md`, under "Where things are". It is followed, never improvised.

1. **Read the layout** and the part's shape in "This project's settings".
2. **Reuse first.** Find the part that already does this kind of thing. A feature extends a part before it adds one.
3. **Say where it lands**: which part, which files, and which existing file it follows as its example. Name that file.
4. **A new part** only when no part fits. It gets the project's shape for a part, and one line in "Where things are".
5. **A new part, or anything new at the top of the repository, needs the owner's yes.** Ask it as a selectable prompt,
   the recommended option first, with what speaks for and against. Then add its line to "Where things are" and one line to `docs/decisions.md`.
6. **Never** a second way of doing what a part already does, a folder outside the layout, or a file that belongs to another part.
7. Then write the brief (the skill `write-brief`) or build. Run `node tools/check-shape.mjs` before you say where it landed.
