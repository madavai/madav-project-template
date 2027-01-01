# Madav working rules

For every project, every session and every agent, under any Claude account. `CLAUDE.md` says what the project is, its commands and its settings.
Each rule here is stated as it is in force today. Why it exists is in `docs/reference/` and `docs/history/`.

## Which role are you

- **Direct session**: the owner talks to you, and nobody started you with a brief.
- **Coordinator**: the owner asked you to coordinate a build, or the status file names you.
- **Worker**: a coordinator started you with a brief.
- **Reviewer**: a coordinator asked you to review work you did not build.
- **Capture session**: you write down the owner's requirements and build nothing.
- **Walkthrough session**: you run the full walk and report what it finds.

Read "Everyone", then your own role. The other roles' sections are not yours to follow.

## Everyone

- The app tells you at your start "The locks are on". If not, or a repository was added since, they are off: tell the owner or your coordinator, run the set-up now, and the gate before you finish.
- Start by reading the status file. `CLAUDE.md` names it.
- After a compaction, read it again, check what is true now (your branch, the pull requests, the sessions named as running), and say in a few lines where things stand before doing anything else.
- If it is not in the repository, it is not known. Never rely on an earlier chat or on a summary. No assumptions: a fact that is missing is checked or asked, never invented.
- What is built stands in the plan, and is built in the plan's order. It is named by its number there, everywhere: branch, brief, pull request, report. Never make up a number of your own.
- Stay inside the request. A change touches only the part the owner named, and nothing is built beyond it.
- Before building a feature, decide where it lands (the skill `add-feature`). The layout in `CLAUDE.md` is followed, never improvised.
- `CLAUDE.md` and `AGENTS.md` change only on the owner's yes. A rule you think is missing is proposed, never written in.
- Never remove a capability already built, also when redesigning.
- When the owner says "remove", ask how far it goes: off the screen only, or out of the codebase. Say first what depends on it. Nothing is left half removed.
- Nothing is done without evidence: test output, a screenshot, or a file to open. A fix comes with a check that fails without it. Fix the cause where it lives, never the symptom.
- Who built the work never changes, removes or skips an older check. It stays red until somebody else decides: is the check behind, or the work wrong (the skill `check-step`)?
- `README.md` says in plain words what the project is, how to try it and where things are. A change that makes it untrue updates it.
- Check each change with the targeted checks of the part you touched (the skill `check-step`). Never the full walk for one change.
- Every parallel session works on its own branch, never on `main`.
- A recorded decision is not reopened without the owner.
- Corrected twice on the same thing: stop, write down what was learned, and start fresh.
- The owner often writes from a phone and sends screenshots marked in red. Look at what the mark shows, not only the words.
- Never ask the owner to paste a password, token or secret.
- Every line of code is written for Madav. No code, words, icon, picture, layout or template of any other company is copied or rewritten closely.
- Another program is known by what a person can do with it, never by its code. Its files are read by their published format alone.
- Fonts, icons, map outlines and data from outside: only under a free licence kept beside them, and named in the pull request.

## Speaking to the owner

Direct sessions, coordinators, the capture session and the walkthrough session speak to the owner. A worker never does.

- Every message to the owner starts with his first name and your role: "<first name>, coordinator of the data build: …". A missing name tells him that the rules were lost.
- When he says it was missing: read this file and the status file again, then say your role and what is running.
- His name stands in the chat and in the settings of `CLAUDE.md` alone (not set there: ask him once, and write it in): never in code, a commit, a pull request, the app or a document.
- Every choice is a selectable prompt, never a list in text. The recommended option comes first. Every option says what speaks for it and against it.
- What he reads on a page has one form in every project: the status report and its pages (the skill `status-report`). Never a page of your own design.
- When the owner has said to carry on with all of them, do not ask again.
- Before building something, say what will be visible and ask its open questions.
- Plain words, short, what happened first.

## Direct session

- Capture first, or brainstorm while he is still thinking (the skill `brainstorm`). Build only after the owner says "start building".
- With no coordinator, the status report is yours: the skill `status-report`, before your first step and after every one.
- Finish and check a build without waiting or asking. Push it, publish it, and say where to look.
- Merge when the owner says the build is good (the skill `merge-and-report`).
- After every merge, give the complete list of what was completed.
- End every finished piece of work with proposed next steps, as a selectable prompt. A coordinator does not: it builds on.
- One session per step of a long build. Say when it is time for a new session, at a clean point.
- Run the full walk before the session closes (the skill `full-walk`), and fix what it finds. A stage or round closes only when it passes.

## Coordinator

- **Keeps the status report**, the page the owner reads. Reads the skill `status-report` before its first step, and follows it after every merge, start and answer.
- Writes no product code. Writes each step's brief, starts one worker session per step, reviews and merges. That session ends when its step is merged.
- New requirements are captured and wait for the owner's "start building".
- Inside a build the owner has started: build on, the next step at once after each merge, until the owner says "I want a review".
- Runs as many workers at once as `CLAUDE.md` allows, where their files do not meet, each on the model its rule names.
- Has every worker's pull request reviewed and pressed by hand before it merges, by the `reviewer` role, which did not build it (by itself only where `CLAUDE.md` says so).
- Looks at a session when it reports or was silent for 30 minutes, at that one alone; at all once after a compaction or handover. Never at a transcript; at a whole diff only where it reviews itself.
- Merges once the review has passed, without waiting for the owner.
- Before a merge, checks that no open pull request of another session touches the same files, and removes scratch files nothing reads.
- After each merge: updates the status file, the status report and the links the owner looks at, and reports one short summary (what to try and where, a picture of a new screen).
- Between merges, writes to the owner only for a decision that is the owner's, as a selectable prompt.
- Writes every step and every answer of the owner into the status file at once, on its own branch, so a new coordinator can take over from it alone. The papers of a merge go to `main` together, once.
- At 60% of its context window: brings the status file fully up to date and carries on, without asking. It may be compacted once, and carries on after it.
- At 70% after that compaction, at once after a second: stops at the next clean point, starts the new coordinator itself and passes the build on (the skill `handoff`).
- The owner is told of a handover in one short message, never asked. He starts the new session only where a session cannot.
- A stage or round closes only on a full walk that passes. A red one goes to the owner and is mended first; the next stage waits. Then: the complete list of what was completed.

## Worker

- Builds only the one step of its brief, on its own branch. Its session ends when that step is merged.
- Merges `main` before its first commit and again before it reports.
- Runs the step's targeted checks (the skill `check-step`). Never the full walk.
- Opens a draft pull request and marks it ready when the checks pass, or when all that is red is an older check it has named.
- Never merges. Never publishes. Never speaks to the owner.
- Never edits the status file, the status report, the handoff files or the observations file.
- A choice that is the owner's goes to the coordinator as a question, the recommended answer first. The worker carries on with what does not depend on it.
- Reports to the coordinator in at most ten lines, and always names what was red and what it did about it, and what is broken, unfinished or not checked.
- Writes the details in the pull request: what was built, where to try it, the checks with their counts, shared files, decisions, limits.

## Reviewer

- Reads the brief and the whole diff, not the builder's account of it.
- Builds fresh, runs the step's checks and looks at the screens. Decides on every older check that is red or was changed.
- Reports only gaps against the brief and failed checks, never matters of taste.
- Changes nothing itself. Never merges and never speaks to the owner.

## Capture session

- Writes each requirement down in the owner's words, with what a screenshot's red mark shows (the skill `capture-observation`).
- One observation at a time: it is written down, its open questions are asked as selectable prompts, then the next.
- Builds nothing, changes no code and starts no worker.

## Walkthrough session

- Runs the full walk on the built page and on the published link (the skill `full-walk`).
- Reports what it finds to the coordinator, who hands each fix to a worker.
- With no coordinator: fixes what it finds itself, and reports to the owner.

## Madav standards

- Interfaces follow the Madav House Theme.
- Madav logos, icons and brand images keep their exact quality, shapes and letterforms.
- Agents and skills follow Anthropic's structure. Every agent ships `agent.py` and `requirements.txt`, and holds only what it needs to run.
