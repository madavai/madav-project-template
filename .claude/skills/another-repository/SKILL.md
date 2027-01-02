---
name: another-repository
description: Read what the work needs from another repository without losing the locks. Use before a repository is added to this session, whenever the work needs the House theme, the template, another Madav project or any other repository, and when the owner gave this session a second repository.
---

# Read another repository

The app runs this project's locks only while the session has this one repository. A second one that is added switches them off for the rest of the session, and nothing of ours can change that.
**So a repository is never added to a session that builds, coordinates or reviews.** What the work needs from it is read in one of two ways.
Another company's code is never read this way: `AGENTS.md`, "Everyone", holds here too.

**A session that builds nothing of the product, coordinates no build and reviews none may have a second repository**, where the owner gave it for reference: a talk with him, a look-up, a brainstorm.
Its locks are off. It says so once, never again, and carries on: it asks for no new session. It still runs the set-up and the gate by hand (`AGENTS.md`, "Everyone"), and watches its own context window, since the memory check is off too.
What is to be built from it is built in a session that has this repository alone. Nothing of a private repository goes into a public project without the owner's yes.

1. **A public repository** (the template, the House theme): read a copy.
   Clone it into a folder outside the project: `git clone --depth 1 https://github.com/<owner>/<name> <folder>`, and without `--depth 1` where its history is needed. Never call `add_repo` for it.
   The locks stay on. Nothing of the copy is committed: the project takes in only what its procedure says.
2. **A private repository**: a helper session reads it, and this session never does.
   Start one session for that one job (`create_session`, its tags hold `checker`). Its first message says exactly what it brings back, and which session it answers to:
   - **words**: it starts on the private repository alone, reads, and answers with what it found (`send_message`), in as many lines as you asked for;
   - **files**: it starts on this project, adds the private repository there, and brings the files in as a pull request, which is reviewed and merged like any other. That helper's own locks are off.
   It does nothing else and ends when that is done. The app may ask the owner to allow its access.
   **A public project takes in no private file.** Where this project is public, the helper brings back words alone, never a file's lines word for word, unless the owner has said yes to those files by name.
   Where this session cannot start one (the last part of the skill `handoff` says when), say what is needed and from where, and stop there: a worker or a reviewer to its coordinator, any other session to the owner.
3. **A session that builds, coordinates or reviews has one all the same**, by mistake, because the owner gave it, or because the work must change both: the locks are off. Say so once (`AGENTS.md`, "Everyone") and stop at the next clean point.
   The work carries on in a new session that has this repository alone: a coordinator by the skill `handoff`, a worker or a reviewer by telling its coordinator, any other session by telling the owner.
