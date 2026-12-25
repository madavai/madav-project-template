---
name: start-project
description: Set up a new project made from the Madav project template. Use when CLAUDE.md still says "Not set up yet", or when the owner says "start project". Nothing of the product is built.
---

# Start a project

This fills in the project's own files, fixes its layout and makes its checks work. Nothing of the product is built.

If this repository is the template itself (`madav-project-template`), stop and say so. The template stays blank.

1. Ask the owner, one selectable prompt at a time, the recommended option first, each option with what speaks for it and against it:
   - what the product is and who it is for (the owner's words go into `docs/product.md`);
   - what must always be true of everything that is built ("Always" in `docs/product.md`);
   - the project's type: a product of several parts, an agent, or a small app;
   - how many workers may run at once;
   - where the owner will look at a build (the one link), if there is one yet;
   - where the pull request checks run: on GitHub's machines or on the owner's own.
2. Propose the layout for that type, and ask the owner to choose it:
   - **A product of several parts** (recommended for a product): `packages/*`, one job a part, each reached only through its own entry file;
     `apps/*`, what runs (a server, a window, a phone app); `docs/`; `tools/`. A part's shape: `src/`, `test/`.
   - **An agent**: `agent.py` and `requirements.txt` at the top, its skills and roles under `.claude/`, in Anthropic's structure.
   - **A small app**: `src/*`, one folder a feature; `tests/`. A part's shape: the entry file the project names.
   Write the chosen layout into "Where things are" in `CLAUDE.md`, one line a part, and the shape into "A part's shape".
   From then on the shape check holds the project to it.
   Ask what puts the work in front of real users, a merge or a command, and write it into "Going live" in `CLAUDE.md`. Nothing does yet: write "nothing yet".
3. Look at the repository and work out the commands: the targeted checks for one change, the full walk, the build, how to publish.
   A command that does not exist yet stays "(not set)". Never invent one.
4. Make the checks work before anything else:
   - put the project's fast checks into `CHECKS` in `tools/gate.mjs`, and its install commands into `STEPS` in `tools/setup.mjs`;
   - a project with no check yet gets its first real one now;
   - the project is not set up until `node tools/gate.mjs --ci` passes.
5. By the project's type:
   - **An agent**: write `agent.py` and `requirements.txt` from the current Agent SDK documentation, never from memory, holding only what the agent needs to run.
   - **Any project with a screen**: take the Madav House Theme in with the skill `update-theme`, before any screen is built.
     Write the screens' paths into "Screens" in the settings, and into `paths:` of `.claude/rules/house-theme.md`.
6. Fill in the rest of `CLAUDE.md`: the project's name, "This project's settings" and "Commands". Remove the "Not set up yet" note.
   Leave its first line, `@AGENTS.md`, as it is. Never edit `AGENTS.md`.
7. Write the status file: which build it is, who coordinates, and that nothing is merged or running yet.
   Write `README.md` in plain words, for a person who does not read code: what it is, how to try it, where things are.
8. Ask the owner, once, to protect `main` on GitHub: a pull request is required, and so is the check named `checks`.
   Only the owner can switch this on. Say where: the repository's Settings, then Branches.
9. Show the owner what was written, then propose next steps as a selectable prompt.
