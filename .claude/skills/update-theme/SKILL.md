---
name: update-theme
description: Take the Madav House theme into this project, or bring a newer one in, from its one home. Use at the set-up of a project with a screen, when the owner says "update the theme", or after the theme was published anew.
---

# The House theme, from its home

The theme has one home: the repository `madavai/madav-house-theme`. A project holds a copy and never edits it.

1. Get `main` of `madavai/madav-house-theme` as a copy, never by adding it to this session (the skill `another-repository`). If this session cannot reach that repository, say so and stop. Never rebuild the theme from memory.
2. Run `node tools/theme.mjs --from <that checkout>`. It replaces `design/house-theme/` and lists what it took.
3. Write the theme's date into "The House theme" in the settings of `CLAUDE.md`.
4. Tell the owner the theme's date and what changed since the copy before: which values, fonts or pictures.
5. If a screen now looks different, show it: a picture before and one after.
6. Run the checks (the skill `check-step`), commit on a branch of your own, and deliver by your role (the skill `merge-and-report`).

Never change a file under `design/house-theme/` by hand. The shape check refuses it.
