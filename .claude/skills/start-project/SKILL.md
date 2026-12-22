---
name: start-project
description: Set up a new project made from the Madav project template. Use when CLAUDE.md still says "Not set up yet", or when the owner says "start project". Nothing of the product is built.
---

# Start a project

This fills in the project's own files and makes its checks work. Nothing of the product is built.

If this repository is the template itself (`madav-project-template`), stop and say so. The template stays blank.

1. Ask the owner, one selectable prompt at a time, the recommended option first, each option with what speaks for it and against it:
   - what the product is and who it is for (the owner's words go into `docs/product.md`);
   - the project's type: an agent, an interface, or something else;
   - how many workers may run at once;
   - where the owner will look at a build (the one link), if there is one yet;
   - where the pull request checks run: on GitHub's machines or on the owner's own.
2. Look at the repository and work out the commands: the targeted checks for one change, the full walk, the build, how to publish.
   A command that does not exist yet stays "(not set)". Never invent one.
3. Make the checks work before anything else:
   - put the project's fast checks into `CHECKS` in `tools/gate.mjs`, and its install commands into `STEPS` in `tools/setup.mjs`;
   - a project with no check yet gets its first real one now;
   - the project is not set up until `node tools/gate.mjs --ci` passes.
4. By the project's type:
   - **An agent**: `agent.py` and `requirements.txt` at the top, in Anthropic's structure, holding only what the agent needs to run.
     Write them from the current Agent SDK documentation, never from memory. The shape check holds that both are there.
   - **An interface**: it follows the Madav House Theme. Before any screen is built, ask the owner where its values come from.
5. Fill in `CLAUDE.md`: the project's name, "This project's settings", "Commands" and "Where things are". Remove the "Not set up yet" note.
   Leave its first line, `@AGENTS.md`, as it is. Never edit `AGENTS.md`.
6. Write the status file: who coordinates, and that nothing is merged or running yet.
7. Ask the owner, once, to protect `main` on GitHub: a pull request is required, and so is the check named `checks`.
   Only the owner can switch this on. Say where: the repository's Settings, then Branches.
8. Show the owner what was written, then propose next steps as a selectable prompt.
