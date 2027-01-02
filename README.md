# Madav project template

The starting point for every Madav project. You bring the idea. Claude does the building, and this template makes sure it works in an organised way. You do not need to read code.

<a href="https://madavai.github.io/madav-project-template/onboarding-kit.html#top"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/hero-dark.webp"><img alt="You say what you want, the project writes it down, agents build it." src="docs/readme/hero-light.webp"></picture></a>

**New here? Click the picture.** It opens the [onboarding kit](https://madavai.github.io/madav-project-template/onboarding-kit.html): one page that explains everything, with examples you can click through.
Every picture on this page opens that part of the kit. Does it not open? Download [`docs/onboarding-kit.html`](docs/onboarding-kit.html) and double-click it.

## What it is

An agent is a Claude session that does a job for you. A new session knows nothing about your project, and a long one can lose track. This template solves that: **everything that matters is written in the project itself.** Any session, on any Claude account, can pick up where the last one stopped.

- **It remembers.** What you want, what you decided and where things stand are files, not lines in an old chat.
- **It sets the rules.** Every agent follows one rulebook, so you never explain how to work twice.
- **It shows you one page**, the same in every project: the blueprint, what you build, and the status, how far it is. [See the page](https://madavai.github.io/madav-project-template/onboarding-kit.html#blueprint).
- **It checks.** Work that fails a check is sent back, and the agent that built it cannot change that check to pass.
- **It is not your product.** It is the workshop. Your project starts as a copy of your own.

## How to try it

Have ready: a GitHub account that may open this template, and a Claude account that can open your GitHub projects. For a project with screens you also need access to `madavai/madav-house-theme`, which holds the Madav look.

1. Press **Use this template** at the top of this page, then **Create a new repository**. Choose Private. Never build in the template itself.
2. Open your new project in a Claude Code session. For a session that builds, choose that one repository alone: with a second one, the locks that run by themselves are off. Where you only discuss or look something up, a second one does no harm.
3. Say **"start project"** and answer two questions: your first name, and whether you build something small, something big or an agent. The session sets up the rest.
4. Talk freely about what you want. The session sorts it into the six chapters of your blueprint. Still thinking? Say **"I am brainstorming"**: nothing is fixed, and your ideas are kept by subject in `docs/brainstorm/`.
5. Say **"I agree with the blueprint. Start building."**

Your project then gets a page of its own in place of this one. Some folders appear only later: see [when each folder appears](https://madavai.github.io/madav-project-template/onboarding-kit.html#when-folders-appear).

## Small, big or an agent

| You are building | Who works on it | How it runs |
|---|---|---|
| **Something small** | One session | It talks to you, builds, and shows you. You say when it is good. |
| **Something big** | A coordinator, workers and a reviewer | You talk to the coordinator. Each step gets a new worker, and somebody else checks it. |
| **An AI agent** | One session | Like something small. At first your agent can only read. It may change something only after your yes. |

Not sure? Choose small. It can grow later. [See every folder each one gets](https://madavai.github.io/madav-project-template/onboarding-kit.html#whole-project).

## How it works

<a href="https://madavai.github.io/madav-project-template/onboarding-kit.html#flow"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/flow-dark.webp"><img alt="From your words to the main version, and back to you." src="docs/readme/flow-light.webp"></picture></a>

<a href="https://madavai.github.io/madav-project-template/onboarding-kit.html#worker"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/worker-dark.webp"><img alt="A worker session in eight steps." src="docs/readme/worker-light.webp"></picture></a>

<a href="https://madavai.github.io/madav-project-template/onboarding-kit.html#handover"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/handover-dark.webp"><img alt="A coordinator hands over by itself." src="docs/readme/handover-light.webp"></picture></a>

## Working day to day

| You say | What happens |
|---|---|
| "Write this down: I want …" | Your wish becomes a step of the plan, and you get its number. That number never changes, and everybody uses it |
| "I am brainstorming" | Nothing is decided while you think. Your ideas are kept by subject in `docs/brainstorm/`, with a mock to try if you ask |
| "Draft the blueprint" | Your brainstorm is sorted into the blueprint, and only what you approve stands in it. "Draft what we discussed" does the same for one long talk |
| "Start building" | The steps you agreed to are built, in the order of the plan. Before that, nothing is |
| "You are the coordinator of this build" | For a big build: this session plans it and starts workers |
| "Status" | Your page is brought up to date: what waits for you, what is done, what is being built and what comes next |
| "Explain this to me on a page" | A page to read, in the same form, beside your blueprint |
| "I want a review" | A coordinator pauses and shows you where things stand |
| "Update the rules" | Your project gets the newest version of this template's rules |

Every message to you starts with your first name. If it is missing, say: "Read `AGENTS.md` and the status file again, then say your role." You decide what is built, whether it is right, and what goes live. Never put a password or a key in the chat.

## Where things are

| Place | What it is for |
|---|---|
| `AGENTS.md` | The rulebook every agent follows, by role |
| `CLAUDE.md` | The settings of one project |
| `docs/` | **The blueprint**, `docs/blueprint.md`, every decision in one line, and **your page**, `docs/status-report.html`. In a big project also the details, in `docs/reference/`: one page a subject, opened only when needed |
| `docs/plan/` | **The plan: what to build.** A small file for each numbered step, such as step 12, "Dark mode". Somebody builds it, and you try it |
| `docs/brainstorm/` | **What you are still thinking about.** One file a subject, kept for good. Nothing in it is agreed or built |
| `docs/adr/` | **Decision pages (ADRs): why.** A choice that is hard to undo or took a long discussion, with its reasons. Nothing is built from it |
| `.claude/` | Step-by-step procedures, ready-made roles, and what is allowed |
| `tools/` | The checks and locks that run by themselves, and the first folders of a new project |
| `docs/onboarding-kit.html` | The onboarding kit |

**To change the template itself:** the rules and procedures are changed here, on its owner's yes, and projects take them in with "Update the rules". A change that makes this page or the onboarding kit untrue updates them too.
