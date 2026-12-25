# Madav project template

The starting point for every Madav project. You bring the idea. Claude does the building, and this template makes sure it works in an organised way.
You do not need to read code.

**New here? Open the onboarding kit.** It explains everything on one page, with examples you can click through.
Open [`docs/onboarding-kit.html`](docs/onboarding-kit.html), press **Download raw file**, then double-click the file you get.

## What it is

An agent is a Claude session that does a job for you. A new session knows nothing about your project, and a long one can lose track.
This template solves that: **everything that matters is written in the project itself.** Any session, on any Claude account, can pick up where the last one stopped.

```mermaid
flowchart LR
  A["You say<br/>what you want"] --> B["The project<br/>writes it down"] --> C["Agents build<br/>and check it"] --> D["You try it"] --> A
```

- **It remembers.** What you want, what you decided and where things stand are files, not lines in an old chat.
- **It sets the rules.** Every agent follows one rulebook, so you never explain how to work twice.
- **It checks.** Work that fails a check is sent back.
- **It is not your product.** It is the workshop. Your project starts as a copy of your own.

## How to try it

Have ready: a GitHub account that may open this template, and a Claude account that can open your GitHub projects.
For a project with screens you also need access to `madavai/madav-house-theme`, which holds the Madav look.

1. Press **Use this template** at the top of this page, then **Create a new repository**. Choose Private. Never build in the template itself.
2. Open your new project in a Claude Code session.
3. Say **"start project"** and answer its questions: what you are building, when the first version is finished, and what it will not do.
4. Describe one thing you want. The agent writes it on a card and reads it back.
5. Say **"start building"**.

This page is then replaced by one about your own project.

## Small, big or an agent

| You are building | Who works on it | How it runs |
|---|---|---|
| **Something small** | One session | It talks to you, builds, and shows you. You say when it is good. |
| **Something big** | A coordinator, workers and a reviewer | You talk to the coordinator. Each step gets a new worker, and somebody else checks it. |
| **An AI agent** | One session | Like something small. At first your agent can only read. It may change something only after your yes. |

Not sure? Choose small. It can grow later.

## Working day to day

| You say | What happens |
|---|---|
| "Write this down: I want …" | Your wish becomes a card, and you get its number |
| "Start building" | The cards you agreed to are built. Before that, nothing is |
| "You are the coordinator of this build" | For a big build: this session plans it and starts workers |
| "What is waiting for me?" | A short list of what needs your answer |
| "I want a review" | A coordinator pauses and shows you where things stand |
| "Update the rules" | Your project gets the newest version of this template's rules |

You decide what is built, whether it is right, and what goes live. Never put a password or a key in the chat.

## Where things are

| Place | What it is for |
|---|---|
| `AGENTS.md` | The rulebook every agent follows, by role |
| `CLAUDE.md` | The settings of one project |
| `docs/` | What you want, what was decided and where things stand |
| `.claude/` | Step-by-step procedures, ready-made roles, and what is allowed |
| `tools/` | The checks and locks that run by themselves, and the first folders of a new project |
| `docs/onboarding-kit.html` | The onboarding kit |

**To change the template itself:** the rules and procedures are changed here, on its owner's yes, and projects take them in with "Update the rules".
A change that makes this page or the onboarding kit untrue updates them too.
