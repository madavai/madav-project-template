---
name: reference-pages
description: Find, write or correct the detailed pages of a big project (docs/reference), which say how its parts fit together and how each subject works today. Use when work needs more detail than the short rules give, before a new subject is built, and when a change makes a page untrue.
---

# The details of a big project

Three places, from short to detailed. Each thing stands in one of them only:

1. `CLAUDE.md`, "Where things are": every part in one line. Every session reads it.
2. A part's own `CLAUDE.md`: its short rules. Read when the part is worked on.
3. `docs/reference/`: the details, one page a subject. Read only when the work needs it, but the one the status file names under "Read first": every coordinator reads that.

**To find something**: open `docs/reference/README.md`, the overview with the list of pages. Open the one page you need, never the whole folder.

**To write a page**:
- Only when its subject is about to be built, or is already there. Never everything at the start: most of it would be wrong by the time it is used.
- One subject a page, `docs/reference/<subject>.md`, in words the owner can read: what it is for, how it works step by step, what must never happen, and which files hold it.
- It says how things are today. Why it was chosen is a decision (the skill `record-decision`). What is wanted is a step of the plan (the skill `capture-observation`).
- Add its line to the list in `docs/reference/README.md`: the subject, and when to open it. A page that grows long is split by subject.
- Never bring a page into a `CLAUDE.md` with `@`: it would load in every session.

**To keep it true**: whoever changes how something works corrects its page in the same pull request. A worker does too. Where a page and the code differ, the code is what is true today: say so, and correct the page.
