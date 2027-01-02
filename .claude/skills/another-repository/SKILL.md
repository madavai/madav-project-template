---
name: another-repository
description: Read what the work needs from another repository without losing the locks. Use before a repository is added to this session, whenever the work needs the House theme, the template, another Madav project or any other repository.
---

# Read another repository

The app runs this project's locks only while the session has this one repository. A second one that is added switches them off for the rest of the session, and nothing of ours can change that.
**So a repository is never added to a session that builds, coordinates or reviews.** What the work needs from it is read in one of two ways.

1. **A public repository** (the template, the House theme): read a copy.
   Clone it into a folder outside the project: `git clone --depth 1 https://github.com/<owner>/<name> <folder>`, and without `--depth 1` where its history is needed. Never call `add_repo` for it.
   The locks stay on. Nothing of the copy is committed: the project takes in only what its procedure says.
2. **A private repository**: a helper session reads it, and this session never does.
   Start one session for that one job (`create_session`, its tags hold `checker`), and say exactly what it brings back:
   - **words**: it starts on the private repository alone, reads, and answers with what it found (`send_message`), in as many lines as you asked for;
   - **files**: it starts on this project, adds the private repository there, and brings the files in as a pull request, which passes the checks like any other.
   It does nothing else and ends when that is done. Its own locks are off. The owner may be asked to allow its access.
   **A public project takes in no private file.** Where this project is public, the helper brings back words alone, unless the owner has said yes to those files by name.
3. **It was added all the same**, by mistake or because the work must change both: the locks are off. Say so (`AGENTS.md`, "Everyone"), stop at the next clean point, and carry on in a new session that has this repository alone.
