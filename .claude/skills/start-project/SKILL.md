---
name: start-project
description: Set up a new project made from the Madav project template. Use when CLAUDE.md still says "Not set up yet", or when the owner says "start project". Nothing of the product is built.
---

# Start a project

Two questions, then the blueprint. This lays the first folders, makes the checks work and fills in the project's own files. Nothing of the product is built.

If this repository is the template itself (`madav-project-template`), stop and say so. The template stays blank.

## The two questions

1. **What is your first name?** Write it into the settings of `CLAUDE.md`, and start every message with it.
2. **What are you building?** Ask it as a selectable prompt, in these plain words. Put the one that fits what the owner has said first, as the recommended one.
   When nothing is known yet, or the owner is not sure, recommend small: it can grow later.
   - **Something small** (`small`): one simple app. For: quick to start and to follow. Against: gets crowded when it has many jobs.
   - **An AI agent** (`agent`): one helper that does a job by itself. For: Anthropic's own structure. Against: it has no screens of its own.
   - **Something big** (`product`): several parts, each with its own short rules. For: many agents can work side by side. Against: more folders than a small thing needs.

What he has already told you is not asked again. **Ask nothing else now.** These are settled without him, and he can change each one later by saying so:

| Setting | How it starts |
|---|---|
| The short name | From the project's name on GitHub: `tools/start.mjs` takes it from there |
| Workers at once | Two, as `CLAUDE.md` says |
| The language | TypeScript for a small or a big project, Python for an agent. Another one only on his yes |
| Where the checks run | GitHub's machines, as `.github/workflows/checks.yml` says |
| The link where he tries the app | "(nothing to try yet)". Asked when there is a first build to try (the skill `merge-and-report`) |
| What puts it in front of real users | "nothing yet". Asked before the first time (the skill `merge-and-report`) |

## Set it up

Tell him in one line that you set it up now, then do all of it without stopping:

1. **Lay the first folders**: `node tools/start.mjs <small|agent|product>`, then `node tools/setup.mjs`.
   It writes the type, the layout and the commands into `CLAUDE.md`, sets up the checks, and takes the starters away. Never lay the folders by hand.
   The starter's greeting is an example. The first real step of the build replaces it.
2. **The checks work before anything else**: the project is not set up until `node tools/gate.mjs --ci` passes. Commit what the set-up made (`package-lock.json`) too.
   A command that does not exist yet stays "(not set)". Never invent one.
3. Fill in the rest of `CLAUDE.md`: the project's name, "This project's settings" and "Commands". Remove the "Not set up yet" note.
   Leave its first line, `@AGENTS.md`, as it is. Never edit `AGENTS.md`.
4. Write the status file: which build it is, who coordinates, and that nothing is merged or running yet.
   Then make his page and give him its link (the skill `status-report`).
   Write `README.md` in plain words, for a person who does not read code: what it is, how to try it, where things are. Keep its line about the onboarding kit.

## Then the blueprint, at once

He is still thinking: the skill `brainstorm` first, and the blueprint when he says "Draft the blueprint".
The skill `make-blueprint`: what is built, and in which order. Nothing is built before the owner agrees with it. What it says settles the rest, before the first step is built:

- **Anything with a screen**: take the Madav House Theme in with the skill `update-theme`, before any screen is built.
  Write the screens' paths into "Screens" in the settings, and into `paths:` of `.claude/rules/house-theme.md`.
- **An agent**: what it knows goes into `agent/`, never into `.claude/`, which holds the rules for building it. A tool that lets it change something is added only on the owner's yes.
- **A product the starter's tools cannot build** (a phone app, another language) gets the tools it needs in their place. The folders, the front doors and a real check stay the same.
  Say so to the owner in one line. Take the versions from the current documentation, never from memory.
  Another language needs his yes first: then name its paths in backticks on the line "Language" in the settings.
- **It turns out bigger or smaller than he chose**: say so, and ask once whether to change it. Folders are changed with the skill `add-feature`.
- **Protect `main`**: when he has agreed with the blueprint, ask him, once, to switch it on: a pull request is required, and so is the check named `checks`.
  Only the owner can do this. Say where: the repository's Settings, then Branches.
