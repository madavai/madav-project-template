---
name: record-decision
description: Write down what was decided or agreed, with the reason, so that no later session opens it again. Use when the owner decides something, when a long discussion ends, when he says "write down what we agreed", and before you propose something that may have been decided already.
---

# Write down what was agreed

A chat is not kept. What is not in a file, the next session does not know.
While he is brainstorming, his firm words stand in the notes of the subject, and become decisions when the blueprint is drafted (the skill `brainstorm`).

1. **Look first**: read `docs/decisions.md`. Is it decided already, say so and open its page. It is changed only on the owner's word.
2. **What kind is it?** A long talk often holds several, and each goes to its own place:
   - something to build, change or mend: a step of the plan (the skill `capture-observation`);
   - what must always be true: "What is always true" in `docs/blueprint.md`;
   - a decision: here.
3. **Every decision gets one line** in `docs/decisions.md`, with the next free number:
   `7. 25 December 2026: the old version is rebuilt as a project of its own.`
4. **A big one gets a page too**: it is hard to undo, or it took a long talk, or somebody will ask later why. Everything else stays one line.
   The page is `docs/adr/<number>-<name>.md`, the number of its line in four digits: `docs/adr/0007-rebuild.md`. The line ends with that path in backticks.
5. **The page**, one page at most, in plain words the owner can read:

   ```
   # 7. The old version is rebuilt as a project of its own

   - Decided: 25 December 2026, "<his words>"

   ## What it was about
   ## What we decided
   ## Why
   ## What we turned down, and why
   ## What follows from it
   ```

   His words and your advice are kept apart: your advice is never his decision. What is still open is no decision: it stays an open question, on its step or in `docs/status.md`.
6. **Read it back to him** before you save it, and correct what he says is not so.
7. **A later decision changes an earlier one**: a new line and, when it is big, a new page. The old page stays, with one line at its top: `- Replaced by: 12`. The old line ends with "(replaced by 12)".
8. `node tools/report.mjs`, so that it stands in the blueprint, chapter 4. Run the shape check, bring it to `main` the same turn, and answer with the number: "Written down as decision 7".
   A worker writes no decision: it tells its coordinator.
