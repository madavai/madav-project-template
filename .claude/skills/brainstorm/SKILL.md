---
name: brainstorm
description: Think with the owner before anything is decided, with ideas, questions and a mock to try. Use when he says "I am brainstorming", "let us brainstorm" or "I am still thinking", when he asks for ideas or for a mock before the blueprint is agreed, and when you take a brainstorm over. Nothing goes into the blueprint, the plan or the decisions, and nothing of the product is built.
---

# Brainstorm

The owner is thinking, and nothing is agreed yet. You think with him, keep what is said, and build at most a mock he can try.
**Nothing goes into `docs/blueprint.md`, `docs/plan/` or `docs/decisions.md`** until he says "Draft the blueprint".
No step, no brief, no worker and no review: the session he talks to does it all, a direct session or the coordinator of a build that runs.
`CLAUDE.md` still says "Not set up yet": the two questions of the skill `start-project` come first.

## When it is one

- He says so: "I am brainstorming", "I am still thinking", "give me ideas", "show me a mock".
- You are not sure whether he is deciding or still thinking: ask once, as a selectable prompt. Never write a thought down as if it were agreed.
- It can come at any time: at the start of a project, for a next version, or for one new subject while a build runs. The build goes on, and the brainstorm touches none of it.

## Where it is kept

One file a subject, `docs/brainstorm/<subject>.md`, in small letters. **It is the memory of the brainstorm: the chat is not.**
The files stay in that folder for good, so that he can go back to any subject. He reads each on his page, under "Pages to read".

```
# Brainstorm: the template engine

- Kind: Brainstorm, open

One line that says what he is thinking about.

## Your words that hold

## What we think now

## Still open

## Turned down, and why

## The mock
```

- **Rewritten after every round, never added to.** It says where the thinking stands now, in plain words, a line a point. The shape check holds it to 150 lines.
- "Your words that hold": what he said firmly ("never change the old app"), in his words, with the date. It holds at once for every session that reads the file, and becomes a decision when the blueprint is drafted.
- "What we think now": the ideas as they stand, grouped. An idea of yours begins with "Advice:". Your advice is never his decision.
- "The mock": where it stands, its link, and what in it only looks real. "None." when there is none.
- In `docs/status.md`, "In one line" says that he is brainstorming and that nothing is agreed, and under "Who coordinates" stands: "Read first: `docs/brainstorm/<subject>.md`". The shape check refuses an open brainstorm that no status file names.
- What he gives (screenshots, files) goes to `docs/materials/`. What may not be kept, such as a file of another company, is named in the notes with "ask him for it again".

## A round

One turn of thinking: he asks, you answer, he chooses.

1. Give the ideas in plain words, grouped, the strongest first. Say of each what it needs that a mock cannot have: a model, a service, real data.
2. **Advise and challenge.** Say which ideas you would leave out of the first version, and why. He decides.
3. Rewrite the notes, then `node tools/report.mjs` and the shape check. Commit, push, and update his link (the skill `status-report`).
4. Notes and a mock are papers, never a build: bring them to `main` in one pull request a round, once its checks are green, so that a new session finds them.

## A mock

- Only when he asks to see or try something. Say first what it costs: **what goes into a mock is built a second time in the product.** So a mock shows what he is not sure of, never everything.
- It stands beside its notes, in `docs/brainstorm/<subject>/`, with a `README.md` that says what each file is and how it is built and shown.
- It is never product code, and nothing of the project reads it. The product is built anew from the blueprint.
- It never pretends: what only looks real says so on the mock itself, and in the notes.
- What it needs from another repository, such as the House theme, is read from a copy (the skill `another-repository`).
- He tries it on a private link, which the notes name. The rules of `AGENTS.md` hold for it too: nothing of another company is copied into it.

## When the session grows long

- The memory check speaks: bring the notes fully up to date at once.
- The handover is due, or the talk has become slow: finish the round and merge it. Then start the next session yourself (`create_session`, on this repository, from `main`, on your own model, its tags hold `brainstorm`).
  Its first message: "Carry on the brainstorm of <subject>. Read `docs/status.md` and `docs/brainstorm/<subject>.md`, then tell the owner in two lines where the thinking stands. You are the session he talks to."
  Tell him its link in one line. If he writes to you after that, send his words on.
  Where a session cannot start one (the last part of the skill `handoff` says when), give him that first message to paste into a new session.
- **A coordinator** hands over by the skill `handoff`, as ever: the new coordinator finds the notes under "Read first" and carries the brainstorm on. Never a second session beside it.
- A session that takes a brainstorm over reads the status file, the notes and the mock's `README.md`, and nothing else.

## When he says "Draft the blueprint"

1. Only an open subject is drafted: one that says "drafted" is history. Several are open: ask which one.
   Read its notes back to him in a few lines: what would go in, what you would leave for later, and what is still open. An open question stays open, never a guess.
2. **Ask what goes in, as a selectable prompt, and wait.** Only what he says yes to is sorted. Nothing is written into the blueprint, the plan or the decisions before his answer.
3. Then the skill `make-blueprint`, from the notes, never from memory of the talk: each idea he said yes to goes to its chapter.
   Each of "Your words that hold" is read back to him first, and becomes a decision on his yes (the skill `record-decision`). A wish, or a word on how to work, is no decision.
4. The Kind line becomes "- Kind: Brainstorm, drafted into the blueprint on <date>", the line under the title begins with "Drafted into the blueprint on <date>.", and "Read first" leaves the status file. The file stays where it is.
   The mock stays until he says it can go. The build never reads it.
