---
name: start-project
description: Set up a new project made from the Madav project template. Use when CLAUDE.md still says "Not set up yet", or when the owner says "start project". Nothing of the product is built.
---

# Start a project

This fills in the project's own files, fixes its layout and makes its checks work. Nothing of the product is built.

If this repository is the template itself (`madav-project-template`), stop and say so. The template stays blank.

0. **The owner's first name.** Ask for it, write it into the settings of `CLAUDE.md`, and start every message with it.
1. **What are you building?** Ask this next, as a selectable prompt, in these plain words. Put the one that fits what the owner has said first, as the recommended one.
   When nothing is known yet, or the owner is not sure, recommend small: it can grow later.
   - **Something small** (`small`): one simple app. For: quick to start and to follow. Against: gets crowded when it has many jobs.
   - **An AI agent** (`agent`): one helper that does a job by itself. For: Anthropic's own structure. Against: it has no screens of its own.
   - **Something big** (`product`): several parts, each with its own short rules. For: many agents can work side by side. Against: more folders than a small thing needs.
2. Ask the rest, one selectable prompt at a time, the recommended option first, each option with what speaks for it and against it:
   - what it is and who it is for (the owner's words go into `docs/product.md`);
   - when this version is finished: one to five things a person can then do. Propose them from what the owner has said. More than five: help him cut, and the rest becomes cards for Later;
   - what it will not do ("What it will not do" in `docs/product.md`);
   - what must always be true of everything that is built ("Always" in `docs/product.md`);
   - its short name, in small letters with dashes;
   - how many workers may run at once;
   - where the owner will look at a build (the one link), if there is one yet;
   - where the pull request checks run: on GitHub's machines or on the owner's own;
   - what puts the work in front of real users, a merge or a command ("Going live" in `CLAUDE.md`). Nothing does yet: write "nothing yet".
3. **Lay the first folders**: `node tools/start.mjs <small|agent|product> <name>`, then `node tools/setup.mjs`.
   It writes the type, the layout and the commands into `CLAUDE.md`, sets up the checks, and takes the starters away. Never lay the folders by hand.
   - A product the starter's tools cannot build (a phone app, another language) gets the tools it needs in their place. The folders, the front doors and a real check stay the same.
     Say so to the owner in one line. Take the versions from the current documentation, never from memory.
   - The starter's greeting is an example. The first real step of the build replaces it.
4. **The checks work before anything else**: the project is not set up until `node tools/gate.mjs --ci` passes. Commit what the set-up made (`package-lock.json`) too.
   A command that does not exist yet stays "(not set)". Never invent one.
5. By what is built:
   - **An agent**: what it knows goes into `agent/`, never into `.claude/`, which holds the rules for building it. A tool that lets it change something is added only on the owner's yes.
   - **Anything with a screen**: take the Madav House Theme in with the skill `update-theme`, before any screen is built.
     Write the screens' paths into "Screens" in the settings, and into `paths:` of `.claude/rules/house-theme.md`.
6. Fill in the rest of `CLAUDE.md`: the project's name, "This project's settings" and "Commands". Remove the "Not set up yet" note.
   Leave its first line, `@AGENTS.md`, as it is. Never edit `AGENTS.md`.
7. Write the status file: which build it is, who coordinates, and that nothing is merged or running yet.
   Then make the first status report and give the owner its link (the skill `status-report`).
   Write `README.md` in plain words, for a person who does not read code: what it is, how to try it, where things are. Keep its line about the onboarding kit.
8. Ask the owner, once, to protect `main` on GitHub: a pull request is required, and so is the check named `checks`.
   Only the owner can switch this on. Say where: the repository's Settings, then Branches.
9. Show the owner what was written, then propose next steps as a selectable prompt.
